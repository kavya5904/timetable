import React, { useState } from 'react';
import { Brain, Save, RotateCcw } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

const STORAGE_KEY = 'phase3_algo_config';

const ALGO_TYPES = [
  { value: 'genetic', label: 'Genetic Algorithm', desc: 'Evolutionary optimization via crossover & mutation' },
  { value: 'simulated_annealing', label: 'Simulated Annealing', desc: 'Thermodynamic search escaping local optima' },
  { value: 'csp', label: 'Constraint Satisfaction', desc: 'Backtracking search for valid assignments' },
  { value: 'hybrid', label: 'Hybrid GA + SA', desc: 'Best-of-both: global exploration + local refinement' },
];

const ALGO_INFO: Record<string, string> = {
  genetic: '🧬 Populations evolve over generations — fitter candidates reproduce, weaker ones are discarded. Excellent for large, complex search spaces.',
  simulated_annealing: '🌡️ Accepts worse solutions early to escape local optima. Temperature decreases over time, converging to a near-optimal solution.',
  csp: '🔗 Systematically explores assignments and backtracks on constraint violations. Guaranteed correct but can be slow for large instances.',
  hybrid: '⚡ Runs GA for global exploration, then switches to SA for fine-grained local search. Best results, highest runtime.',
};

interface AlgoConfig {
  algorithmType: string;
  populationSize: number;
  mutationRate: number;
  crossoverRate: number;
  elitismRate: number;
  maxIterations: number;
  runtimeLimit: number;
  convergenceThreshold: number;
}

const DEFAULTS: AlgoConfig = {
  algorithmType: 'genetic',
  populationSize: 150,
  mutationRate: 0.05,
  crossoverRate: 0.80,
  elitismRate: 0.10,
  maxIterations: 1000,
  runtimeLimit: 5,
  convergenceThreshold: 0.95,
};

function loadConfig(): AlgoConfig {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}

function SliderRow({ label, description, value, min, max, step, format, onChange }: {
  label: string; description: string; value: number; min: number; max: number;
  step: number; format?: (v: number) => string; onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="py-3.5 border-b border-gray-100 last:border-0">
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-sm font-medium text-gray-800">{label}</p>
          <p className="text-xs text-gray-500 mt-0.5">{description}</p>
        </div>
        <span className="text-sm font-bold text-primary-600 min-w-[64px] text-right tabular-nums">
          {format ? format(value) : value}
        </span>
      </div>
      <div className="relative h-2 bg-gray-200 rounded-full">
        <div
          className="absolute top-0 left-0 h-2 bg-primary-400 rounded-full pointer-events-none"
          style={{ width: `${pct}%` }}
        />
        <input
          type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div
          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white border-2 border-primary-500 rounded-full shadow-sm pointer-events-none"
          style={{ left: `calc(${pct}% - 8px)` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-gray-400 mt-1.5">
        <span>{format ? format(min) : min}</span>
        <span>{format ? format(max) : max}</span>
      </div>
    </div>
  );
}

export default function AlgorithmConfigPage() {
  const [config, setConfig] = useState<AlgoConfig>(loadConfig);

  function update<K extends keyof AlgoConfig>(key: K, value: AlgoConfig[K]) {
    setConfig(prev => ({ ...prev, [key]: value }));
  }

  function handleSave() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    toast.success('Algorithm configuration saved');
  }

  function handleReset() {
    setConfig({ ...DEFAULTS });
    toast('Reset to defaults', { icon: '↩️' });
  }

  const pct = (v: number) => `${(v * 100).toFixed(0)}%`;

  return (
    <div>
      <PageHeader
        title="Algorithm Configuration"
        description="Fine-tune the AI generation engine parameters for optimal timetable quality"
        actions={
          <div className="flex gap-2">
            <button onClick={handleReset} className="btn-secondary flex items-center gap-2">
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
            <button onClick={handleSave} className="btn-primary flex items-center gap-2">
              <Save className="w-4 h-4" /> Save Config
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Algorithm Type */}
        <div className="card lg:col-span-2">
          <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Brain className="w-4 h-4 text-purple-500" /> Algorithm Type
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            {ALGO_TYPES.map(a => (
              <button
                key={a.value}
                type="button"
                onClick={() => update('algorithmType', a.value)}
                className={cn(
                  'p-3.5 rounded-lg border-2 text-left transition-all',
                  config.algorithmType === a.value
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                )}
              >
                <p className={cn('text-xs font-semibold leading-tight', config.algorithmType === a.value ? 'text-primary-700' : 'text-gray-800')}>{a.label}</p>
                <p className="text-[10px] text-gray-500 mt-1 leading-tight">{a.desc}</p>
              </button>
            ))}
          </div>
          <div className="px-4 py-3 bg-gray-50 rounded-lg text-xs text-gray-600 leading-relaxed">
            {ALGO_INFO[config.algorithmType]}
          </div>
        </div>

        {/* Population */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Population Parameters</h2>
          <p className="text-xs text-gray-400 mb-3">Controls diversity and coverage of the search space</p>
          <SliderRow label="Population Size" description="Number of candidate timetables per generation" value={config.populationSize} min={50} max={500} step={10} onChange={v => update('populationSize', v)} />
          <SliderRow label="Elitism Rate" description="Top fraction of population preserved unchanged" value={config.elitismRate} min={0.05} max={0.30} step={0.01} format={pct} onChange={v => update('elitismRate', v)} />
        </div>

        {/* Genetic Operators */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Genetic Operators</h2>
          <p className="text-xs text-gray-400 mb-3">Controls exploration vs exploitation trade-off</p>
          <SliderRow label="Mutation Rate" description="Probability of random gene change per individual" value={config.mutationRate} min={0.01} max={0.50} step={0.01} format={pct} onChange={v => update('mutationRate', v)} />
          <SliderRow label="Crossover Rate" description="Probability of combining two parent solutions" value={config.crossoverRate} min={0.50} max={0.99} step={0.01} format={pct} onChange={v => update('crossoverRate', v)} />
        </div>

        {/* Termination */}
        <div className="card">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Termination Criteria</h2>
          <p className="text-xs text-gray-400 mb-3">When to stop the algorithm</p>
          <SliderRow label="Max Iterations" description="Hard stop after this many generations" value={config.maxIterations} min={100} max={5000} step={100} onChange={v => update('maxIterations', v)} />
          <SliderRow label="Runtime Limit (min)" description="Wall-clock stop after this duration" value={config.runtimeLimit} min={1} max={60} step={1} format={v => `${v}m`} onChange={v => update('runtimeLimit', v)} />
          <SliderRow label="Convergence Threshold" description="Stop early when fitness reaches this score" value={config.convergenceThreshold} min={0.70} max={1.00} step={0.01} format={pct} onChange={v => update('convergenceThreshold', v)} />
        </div>

        {/* Summary card */}
        <div className="card bg-gray-50">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Configuration Summary</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Algorithm', value: ALGO_TYPES.find(a => a.value === config.algorithmType)?.label.split(' ')[0] || '' },
              { label: 'Population', value: config.populationSize },
              { label: 'Elitism', value: pct(config.elitismRate) },
              { label: 'Mutation', value: pct(config.mutationRate) },
              { label: 'Crossover', value: pct(config.crossoverRate) },
              { label: 'Max Iter.', value: config.maxIterations },
              { label: 'Time Limit', value: `${config.runtimeLimit}m` },
              { label: 'Convergence', value: pct(config.convergenceThreshold) },
            ].map(item => (
              <div key={item.label} className="bg-white rounded-lg px-3 py-2.5 shadow-sm flex items-center justify-between">
                <span className="text-xs text-gray-500">{item.label}</span>
                <span className="text-sm font-bold text-primary-600">{item.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 rounded-lg bg-primary-50 border border-primary-100 text-xs text-primary-700">
            <span className="font-medium">Estimated time:</span>{' '}
            {config.algorithmType === 'csp' ? '30–120s' : `${Math.max(1, Math.round(config.maxIterations / 200 * config.runtimeLimit * 0.4))}–${config.runtimeLimit}m`}
            {' '}for {config.populationSize} candidates × {config.maxIterations} iterations
          </div>
        </div>
      </div>
    </div>
  );
}
