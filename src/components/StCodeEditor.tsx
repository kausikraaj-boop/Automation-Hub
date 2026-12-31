import React, { useEffect, useRef } from 'react';
import { EditorState } from '@codemirror/state';
import {
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import {
  HighlightStyle,
  StreamLanguage,
  bracketMatching,
  indentOnInput,
  syntaxHighlighting,
} from '@codemirror/language';
import { autocompletion, completionKeymap, type CompletionContext } from '@codemirror/autocomplete';
import { lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint';
import { tags } from '@lezer/highlight';
import type { PlcDiagnostic } from '../plc/types';

const ST_KEYWORDS = new Set([
  'PROGRAM', 'END_PROGRAM', 'VAR', 'VAR_INPUT', 'VAR_OUTPUT', 'END_VAR', 'AT',
  'IF', 'THEN', 'ELSIF', 'ELSE', 'END_IF',
  'CASE', 'OF', 'END_CASE',
  'FOR', 'TO', 'BY', 'DO', 'END_FOR',
  'WHILE', 'END_WHILE', 'REPEAT', 'UNTIL', 'END_REPEAT',
  'EXIT', 'RETURN', 'FUNCTION', 'END_FUNCTION', 'FUNCTION_BLOCK', 'END_FUNCTION_BLOCK',
  'AND', 'OR', 'XOR', 'NOT', 'MOD',
]);

const ST_TYPES = new Set(['BOOL', 'INT', 'DINT', 'REAL', 'TIME', 'TON', 'TOF', 'TP', 'CTU', 'CTD']);
const ST_ATOMS = new Set(['TRUE', 'FALSE']);
const ST_BUILTINS = new Set(['ABS', 'MIN', 'MAX', 'SEL', 'LIMIT', 'INT_TO_REAL', 'REAL_TO_INT', 'TIME_TO_INT']);

const stLanguage = StreamLanguage.define<{ inComment: boolean }>({
  startState: () => ({ inComment: false }),
  token(stream, state) {
    if (state.inComment) {
      if (stream.match(/\*\)/)) {
        state.inComment = false;
        return 'comment';
      }
      stream.next();
      return 'comment';
    }
    if (stream.eatSpace()) return null;
    if (stream.match('//')) {
      stream.skipToEnd();
      return 'comment';
    }
    if (stream.match('(*')) {
      state.inComment = true;
      return 'comment';
    }
    if (stream.match(/^%([IQM]X\d+\.\d+|[IQM]W\d+)/i)) {
      return 'attributeName';
    }
    if (stream.match(/^(?:TIME|T)#[0-9._a-z]+/i)) {
      return 'number';
    }
    if (stream.match(/^\d+(?:\.\d+)?/)) {
      return 'number';
    }
    if (stream.match(/^(:=|=>|<>|<=|>=|[+\-*/=<>])/)) {
      return 'operator';
    }
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*/)) {
      const upper = stream.current().toUpperCase();
      if (ST_KEYWORDS.has(upper)) return 'keyword';
      if (ST_TYPES.has(upper)) return 'typeName';
      if (ST_ATOMS.has(upper)) return 'bool';
      if (ST_BUILTINS.has(upper)) return 'function(variableName)';
      return 'variableName';
    }
    stream.next();
    return null;
  },
});

const stHighlightStyle = HighlightStyle.define([
  { tag: tags.keyword, color: '#FF9F1C', fontWeight: '600' },
  { tag: tags.typeName, color: '#38BDF8', fontWeight: '600' },
  { tag: tags.attributeName, color: '#7DD3FC' },
  { tag: tags.bool, color: '#FDBA74', fontWeight: '600' },
  { tag: tags.number, color: '#FDE68A' },
  { tag: tags.operator, color: '#CBD5E1' },
  { tag: tags.comment, color: '#7E8594', fontStyle: 'italic' },
  { tag: tags.function(tags.variableName), color: '#38BDF8' },
  { tag: tags.variableName, color: '#F4F7FB' },
]);

const stEditorTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#07080A',
      color: '#F4F7FB',
      height: '100%',
    },
    '.cm-content': {
      caretColor: '#FF9F1C',
      padding: '12px 0',
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: '#FF9F1C',
      borderLeftWidth: '2px',
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': {
      backgroundColor: 'rgba(56, 189, 248, 0.22)',
    },
    '.cm-gutters': {
      backgroundColor: '#0C0E12',
      color: '#7E8594',
      borderRight: '1px solid #1B1F27',
      minWidth: '48px',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#111318',
      color: '#F4F7FB',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(24, 27, 34, 0.8)',
    },
    '.cm-tooltip': {
      backgroundColor: '#111318',
      border: '1px solid #22262F',
      color: '#F4F7FB',
      borderRadius: '8px',
    },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
      backgroundColor: '#22262F',
      color: '#FF9F1C',
    },
    '.cm-diagnostic-error': {
      borderLeft: '3px solid #EF4444',
      paddingLeft: '8px',
    },
  },
  { dark: true },
);

const COMPLETIONS = [
  ...Array.from(ST_KEYWORDS).map((label) => ({ label, type: 'keyword' })),
  ...Array.from(ST_TYPES).map((label) => ({ label, type: 'type' })),
  ...Array.from(ST_BUILTINS).map((label) => ({ label, type: 'function' })),
  ...['%IX0.0', '%IX0.1', '%IX0.2', '%IX0.3', '%QX0.0', '%QX0.1', '%QX0.2', '%QX0.3', '%MX0.0', '%IW0', 'T#1s', 'T#2s', 'T#500ms'].map(
    (label) => ({ label, type: 'constant' }),
  ),
  { label: 'IF ... END_IF', apply: 'IF  THEN\n  \nEND_IF;', type: 'snippet', detail: 'Conditional block' },
  { label: 'CASE ... END_CASE', apply: 'CASE State OF\n  0:\n    \nELSE\n  State := 0;\nEND_CASE;', type: 'snippet', detail: 'State machine' },
  { label: 'TON call', apply: 'T1(IN := , PT := T#2s);', type: 'snippet', detail: 'On-delay timer' },
  { label: 'CTU call', apply: 'C1(CU := , R := , PV := 5);', type: 'snippet', detail: 'Count-up counter' },
];

function stCompletionSource(context: CompletionContext) {
  const word = context.matchBefore(/[%A-Za-z_][A-Za-z0-9_.#]*/);
  if (!word && !context.explicit) return null;
  return {
    from: word ? word.from : context.pos,
    options: COMPLETIONS,
    validFor: /^[%A-Za-z0-9_.#]*$/,
  };
}

interface StCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  diagnostics: PlcDiagnostic[];
  readOnly?: boolean;
  ariaLabel?: string;
}

export const StCodeEditor: React.FC<StCodeEditorProps> = ({
  value,
  onChange,
  diagnostics,
  readOnly = false,
  ariaLabel = 'Structured Text Code Editor',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        indentOnInput(),
        bracketMatching(),
        lintGutter(),
        stLanguage,
        syntaxHighlighting(stHighlightStyle),
        stEditorTheme,
        autocompletion({ override: [stCompletionSource] }),
        keymap.of([...defaultKeymap, ...historyKeymap, ...completionKeymap, indentWithTab]),
        EditorState.tabSize.of(2),
        EditorState.readOnly.of(readOnly),
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Mount once per readOnly/ariaLabel
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, ariaLabel]);

  // Sync external document updates (sample load, format, reset)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  // Sync parser/runtime diagnostics into CodeMirror lint layer
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const doc = view.state.doc;
    const cmDiagnostics: Diagnostic[] = diagnostics.map((d) => {
      const safeLine = Math.max(1, Math.min(doc.lines, d.line));
      const lineInfo = doc.line(safeLine);
      const from = Math.min(lineInfo.to, lineInfo.from + Math.max(0, d.column - 1));
      const to = d.endColumn
        ? Math.min(lineInfo.to, lineInfo.from + Math.max(d.column, d.endColumn - 1))
        : Math.min(lineInfo.to, from + 1);
      return {
        from,
        to: Math.max(from, to),
        severity: d.severity,
        message: d.message,
      };
    });
    view.dispatch(setDiagnostics(view.state, cmDiagnostics));
  }, [diagnostics]);

  return <div ref={hostRef} className="h-full w-full overflow-hidden rounded-b-lg" data-testid="st-code-editor" />;
};
