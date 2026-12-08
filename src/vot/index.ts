import { initVotTranslation } from './translation';
import { initVotPanel } from './ui';
import { initVotSubtitles } from './subtitles';
import { installSabrCapture } from './sabr';
import { configRead, configWrite } from '../config';

export function initVot() {
  // 08.12.2026: languages were changed blindly while the panel was hidden; start clean once
  if (!configRead('votLangsReset1')) {
    configWrite('votFromLang', 'auto');
    configWrite('votToLang', 'ru');
    configWrite('votLangsReset1', true);
  }
  installSabrCapture();
  const start = () => {
    void initVotTranslation();
    void initVotSubtitles();
    initVotPanel();
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
}
