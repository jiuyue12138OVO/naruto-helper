// 梯度徽章统一配色：深色底用 -400 级文字，暖色底加深文字并降低透明度
export const TIER_COLORS: Record<string, string> = {
  '天王': 'bg-red-500/15 text-red-400 border-red-500/25 warm:bg-red-500/10 warm:text-red-700 warm:border-red-500/30',
  '伪天王': 'bg-orange-500/15 text-orange-400 border-orange-500/25 warm:bg-orange-500/10 warm:text-orange-700 warm:border-orange-500/30',
  't0顶': 'bg-amber-500/15 text-amber-400 border-amber-500/25 warm:bg-amber-500/10 warm:text-amber-700 warm:border-amber-500/30',
  't0上': 'bg-yellow-500/15 text-yellow-400 border-yellow-500/25 warm:bg-yellow-500/10 warm:text-yellow-700 warm:border-yellow-500/30',
  't0中': 'bg-green-500/15 text-green-400 border-green-500/25 warm:bg-green-500/10 warm:text-green-700 warm:border-green-500/30',
  't0下': 'bg-blue-500/15 text-blue-400 border-blue-500/25 warm:bg-blue-500/10 warm:text-blue-700 warm:border-blue-500/30',
  '准t0': 'bg-purple-500/15 text-purple-400 border-purple-500/25 warm:bg-purple-500/10 warm:text-purple-700 warm:border-purple-500/30',
  't1': 'bg-slate-400/15 text-slate-200 border-slate-400/25 warm:bg-slate-500/10 warm:text-slate-700 warm:border-slate-500/30',
  '准t1': 'bg-slate-400/10 text-slate-300 border-slate-400/25 warm:bg-slate-500/10 warm:text-slate-600 warm:border-slate-500/30',
  't2': 'bg-slate-500/10 text-slate-400 border-slate-500/20 warm:bg-slate-500/10 warm:text-slate-600 warm:border-slate-500/25',
  't3': 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20 warm:bg-zinc-500/10 warm:text-zinc-600 warm:border-zinc-500/25',
  '...': 'bg-stone-500/10 text-stone-400 border-stone-500/20 warm:bg-stone-500/10 warm:text-stone-600 warm:border-stone-500/25',
}
