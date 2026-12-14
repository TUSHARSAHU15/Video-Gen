import React from 'react';
import { Check, ExternalLink, KeyRound, Loader2, Trash2, X } from 'lucide-react';
import {
  fetchSettings,
  testGeminiConnection,
  updateSettings,
  type StudioSettings,
} from '../api';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onSettingsChanged: (settings: StudioSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  onSettingsChanged,
}) => {
  const [settings, setSettings] = React.useState<StudioSettings | null>(null);
  const [apiKeyInput, setApiKeyInput] = React.useState('');
  const [storyboardModel, setStoryboardModel] = React.useState<StudioSettings['storyboardModel']>(
    'opencode/deepseek-v4.1-flash-free',
  );
  const [ttsModel, setTtsModel] =
    React.useState<StudioSettings['ttsModel']>('gemini-3.8-flash-tts');
  const [ttsFallback, setTtsFallback] = React.useState<StudioSettings['ttsFallback']>('local');

  const [isSaving, setIsSaving] = React.useState(false);
  const [isTesting, setIsTesting] = React.useState(false);
  const [testResult, setTestResult] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setTestResult(null);
    setErrorMsg(null);
    setApiKeyInput('');
    void fetchSettings()
      .then((s) => {
        setSettings(s);
        setStoryboardModel(s.storyboardModel);
        setTtsModel(s.ttsModel);
        setTtsFallback(s.ttsFallback);
      })
      .catch((err: Error) => setErrorMsg(err.message));
  }, [open]);

  if (!open) return null;

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setErrorMsg(null);
      const updated = await updateSettings({
        apiKey: apiKeyInput.trim() || undefined,
        storyboardModel,
        ttsModel,
        ttsFallback,
      });
      setSettings(updated);
      setApiKeyInput('');
      onSettingsChanged(updated);
      setTestResult({ ok: true, message: 'Settings saved locally.' });
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearKey = async () => {
    try {
      setIsSaving(true);
      setErrorMsg(null);
      const updated = await updateSettings({ clearApiKey: true });
      setSettings(updated);
      setApiKeyInput('');
      onSettingsChanged(updated);
      setTestResult(null);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    try {
      setIsTesting(true);
      setTestResult(null);
      setErrorMsg(null);
      const res = await testGeminiConnection(apiKeyInput.trim() || undefined, storyboardModel);
      if (res.ok) {
        setTestResult({
          ok: true,
          message: `Gemini connected (${res.model}) in ${res.latencyMs}ms`,
        });
      } else {
        setTestResult({
          ok: false,
          message: res.error || 'Connection failed',
        });
      }
    } catch (err) {
      setTestResult({ ok: false, message: (err as Error).message });
    } finally {
      setIsTesting(false);
    }
  };

  const sourceLabel =
    settings?.source === 'local-env'
      ? '.env (studio)'
      : settings?.source === 'legacy-env'
        ? '.env (school-promo-video)'
        : settings?.source === 'process'
          ? 'environment'
          : 'not set';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0A0A0B] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">AI & Audio Settings</h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Script uses OpenCode (free); Gemini is used only for voice with local fallback.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Local Capabilities Badges */}
        <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#111113] px-2.5 py-1 text-zinc-300">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                settings?.hasOpencode ? 'bg-emerald-400' : 'bg-zinc-500'
              }`}
            />
            OpenCode CLI: {settings?.hasOpencode ? 'Ready' : 'Not Found'}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#111113] px-2.5 py-1 text-zinc-300">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                settings?.hasLocalTts ? 'bg-emerald-400' : 'bg-zinc-500'
              }`}
            />
            Local Kokoro Voice: {settings?.hasLocalTts ? 'Ready' : 'Missing'}
          </span>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Model Selection */}
        <div className="space-y-3 border-t border-white/[0.08] pt-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-zinc-400">Script & Storyboard Model</span>
            <select
              value={storyboardModel}
              onChange={(e) =>
                setStoryboardModel(e.target.value as StudioSettings['storyboardModel'])
              }
              className="w-full rounded-lg border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
            >
              <optgroup label="OpenCode Free (Recommended — Saves Gemini Quota)">
                <option value="opencode/deepseek-v4.1-flash-free">
                  opencode/deepseek-v4.1-flash-free (DeepSeek Free)
                </option>
                <option value="opencode/nemotron-3.5-super-vl-free">
                  opencode/nemotron-3.5-super-vl-free (Reads Screenshots Free)
                </option>
                <option value="opencode/mimo-v2.6-flash-free">
                  opencode/mimo-v2.6-flash-free (Fast Free)
                </option>
                <option value="opencode/flint-40b-free">opencode/flint-40b-free</option>
                <option value="opencode/big-pickle">opencode/big-pickle</option>
              </optgroup>
              <optgroup label="Gemini API">
                <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                <option value="gemini-4-neon">gemini-4-neon</option>
              </optgroup>
            </select>
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-400">Gemini Audio Model</span>
              <select
                value={ttsModel}
                onChange={(e) => setTtsModel(e.target.value as StudioSettings['ttsModel'])}
                className="w-full rounded-lg border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
              >
                <option value="gemini-3.8-flash-tts">gemini-3.8-flash-tts</option>
                <option value="gemini-3.8-flash-lite-tts">gemini-3.8-flash-lite-tts</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-400">When Gemini Audio Quota Ends</span>
              <select
                value={ttsFallback}
                onChange={(e) => setTtsFallback(e.target.value as StudioSettings['ttsFallback'])}
                className="w-full rounded-lg border border-white/10 bg-[#111113] px-3 py-2 text-xs text-white focus:border-white/30 focus:outline-none"
              >
                <option value="local">Local Offline (Kokoro ONNX)</option>
                <option value="edge">Free Online (Edge TTS)</option>
              </select>
            </label>
          </div>
        </div>

        {/* Gemini API Key Section (for Audio) */}
        <div className="space-y-3 border-t border-white/[0.08] pt-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
              <KeyRound className="h-3.5 w-3.5 text-zinc-400" /> Gemini API Key (For Audio)
            </span>
            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <span
                className={`h-2 w-2 rounded-full ${
                  settings?.hasGeminiKey ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {settings?.hasGeminiKey ? (
                <span className="font-mono text-zinc-300">
                  {settings.maskedKey} <span className="text-zinc-500">({sourceLabel})</span>
                </span>
              ) : (
                <span>Not set (uses Local fallback)</span>
              )}
            </div>
          </div>

          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder={
              settings?.hasGeminiKey
                ? 'Paste new GEMINI_API_KEY to replace...'
                : 'Paste free GEMINI_API_KEY from Google AI Studio...'
            }
            className="w-full rounded-lg border border-white/10 bg-[#111113] px-3 py-2 font-mono text-xs text-white placeholder-zinc-500 focus:border-white/30 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white"
            >
              Google AI Studio <ExternalLink className="h-3 w-3" />
            </a>

            <div className="flex items-center gap-2">
              {settings?.hasGeminiKey && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleClearKey}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              )}
              <button
                type="button"
                disabled={isTesting || (!apiKeyInput.trim() && !settings?.hasGeminiKey)}
                onClick={handleTest}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 disabled:opacity-40"
              >
                {isTesting ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                Test Gemini
              </button>
            </div>
          </div>

          {testResult && (
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs ${
                testResult.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              {testResult.ok && <Check className="h-3.5 w-3.5" />}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            Close
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
          >
            {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
