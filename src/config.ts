import * as vscode from 'vscode';
import { CWrapConfig, LanguageConfig } from './types';

export function getConfig(): CWrapConfig {
  const config = vscode.workspace.getConfiguration('cwrap');
  return {
    column: config.get<number>('column', 80),
    autoWrap: config.get<boolean>('autoWrap', true),
    languages: config.get<Record<string, LanguageConfig>>('languages', {}),
  };
}

export function getLanguageConfig(languageId: string): LanguageConfig | undefined {
  const config = getConfig();
  return config.languages[languageId];
}
