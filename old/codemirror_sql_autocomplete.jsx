/*
  CodeMirror SQL autocomplete example (React)
  - Fake catalog (tables + columns) included to simulate behavior
  - Autocomplete suggestions:
    * table names
    * column names filtered when typing `table.` or `alias.`
    * simple alias resolution from `FROM <table> <alias>` and `JOIN <table> <alias>`

  Packages required:
    npm i react react-dom @uiw/react-codemirror @codemirror/lang-sql @codemirror/autocomplete

  This file exports a default React component you can drop into a CRA/Vite app.
*/

import React, { useCallback, useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { autocompletion } from '@codemirror/autocomplete';

// === Fake catalog ===
const FAKE_CATALOG = {
  tables: [
    { name: 'users', columns: ['id', 'name', 'email', 'created_at'] },
    { name: 'orders', columns: ['id', 'user_id', 'total', 'status', 'created_at'] },
    { name: 'products', columns: ['id', 'sku', 'title', 'price', 'stock'] },
    { name: 'order_items', columns: ['id', 'order_id', 'product_id', 'qty', 'price'] },
  ],
  functions: [
    { name: 'NOW', signature: 'NOW()' },
    { name: 'COUNT', signature: 'COUNT(expr)' },
  ],
};

// utility: find table by name
const findTable = (name) => FAKE_CATALOG.tables.find(t => t.name.toLowerCase() === name.toLowerCase());

// utility: parse simple aliases from SQL text
// finds patterns like: FROM users u, JOIN orders o
function extractAliases(docText) {
  const aliasMap = {}; // alias -> table
  // simple regex: (FROM|JOIN) <table> (<alias>)?
  const regex = /\b(?:FROM|JOIN)\s+([a-zA-Z0-9_\.\"]+)\s+(?:AS\s+)?([a-zA-Z0-9_]+)\b/gi;
  let m;
  while ((m = regex.exec(docText)) !== null) {
    const table = m[1].replace(/\"/g, '');
    const alias = m[2];
    // normalize remove schema prefix if present
    const parts = table.split('.');
    const tableName = parts[parts.length - 1];
    aliasMap[alias] = tableName;
  }
  return aliasMap;
}

export default function CodeMirrorSqlAutocompleteExample() {
  const [value, setValue] = useState('SELECT u. FROM users u JOIN orders o ON u.id = o.user_id\nWHERE ');

  const completionSource = useCallback((context) => {
    const word = context.matchBefore(/[\w\.]+/);
    // only trigger if there's something to complete or explicit
    if (!word && !context.explicit) return null;

    const from = word ? word.from : context.pos;
    const beforeCursor = context.state.sliceDoc(0, context.pos);

    // try to detect pattern like: <identifier>.
    // we'll look back a few chars to search for token ending with a dot
    const tokenBeforeDotMatch = /([a-zA-Z0-9_]+)\.$/.exec(beforeCursor.slice(Math.max(0, beforeCursor.length - 100)));

    // build alias map from whole document
    const aliases = extractAliases(context.state.doc.toString());

    // if tokenBeforeDotMatch exists, we need to suggest columns for that table/alias
    if (tokenBeforeDotMatch) {
      const token = tokenBeforeDotMatch[1];
      let tableName = null;
      // if token is an alias, map to table
      if (aliases[token]) tableName = aliases[token];
      else tableName = token; // assume it's a table name

      const table = findTable(tableName);
      if (table) {
        const options = table.columns.map(c => ({ label: c, type: 'property', info: `${table.name}.${c}` }));
        return {
          from: context.pos,
          options,
        };
      }
      // if table not found, fallthrough to table suggestions
    }

    // no dot context: suggest tables, functions and columns (scoped as general suggestions)
    const tableOptions = FAKE_CATALOG.tables.map(t => ({ label: t.name, type: 'keyword', info: `table — ${t.columns.length} cols` }));
    const funcOptions = FAKE_CATALOG.functions.map(f => ({ label: f.name, type: 'function', info: f.signature }));

    // also include top columns (optionally)
    const topColumns = [];
    FAKE_CATALOG.tables.slice(0, 3).forEach(t => {
      t.columns.slice(0, 3).forEach(c => topColumns.push({ label: c, type: 'variable', info: `column — ${t.name}` }));
    });

    const options = [...tableOptions, ...funcOptions, ...topColumns];
    return { from, options };
  }, []);

  const extensions = useMemo(() => [
    sql(),
    autocompletion({ override: [completionSource] }),
  ], [completionSource]);

  return (
    <div style={{ maxWidth: 900, margin: '20px auto', fontFamily: 'Inter, system-ui, Arial' }}>
      <h2>CodeMirror SQL Autocomplete (fake catalog)</h2>
      <p style={{ color: '#555' }}>Type <code>users.</code> or add an alias like <code>FROM users u</code> and then type <code>u.</code> to see column suggestions.</p>

      <CodeMirror
        value={value}
        height="320px"
        extensions={extensions}
        onChange={(val) => setValue(val)}
        basicSetup={{ foldGutter: true, highlightActiveLine: true }}
      />

      <div style={{ marginTop: 12, color: '#333' }}>
        <strong>Fake catalog used:</strong>
        <pre style={{ background: '#f6f8fa', padding: 8, borderRadius: 6 }}>{JSON.stringify(FAKE_CATALOG, null, 2)}</pre>
      </div>

    </div>
  );
}
