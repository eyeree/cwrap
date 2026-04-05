import * as vscode from 'vscode';
import { wrapCommentAtCursor, wrapFileComments } from './commands';
import { handleDocumentChange } from './autoWrap';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('cwrap.wrapComment', wrapCommentAtCursor)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('cwrap.wrapFile', wrapFileComments)
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument(handleDocumentChange)
  );
}

export function deactivate(): void {
  // nothing to clean up
}
