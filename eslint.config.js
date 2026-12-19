import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'chess.min.js', 'stockfish-19-lite-single.js', 'public/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
