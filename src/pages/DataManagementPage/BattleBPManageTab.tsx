import { useState, useMemo, useEffect, useCallback } from 'react'
import { Save, Search, Trash2, ArrowUpDown, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch' // ✨ 新增：开关组件
import { toast } from 'sonner'
import { useData } from '@/contexts/DataContext'
import { IBPCounter } from '@/data/battleBp'
import type { INinja } from '@/data/ninjas'
import { Image } from '@/components/ui/image'

const TIER_ORDER = ['天王', '伪天王', 't0顶', 't0上', 't0中', 't0下', '准t0', 't1', '准t1', 't2', 't3', '...']

// 按游戏内编号升序，编号缺失的排最后，同编号按名称
const sortByGameOrderAsc = <T extends { gameOrder?: number; name: string }>(a: T, b: T) => {
  const ga = a.gameOrder ?? Number.MAX_SAFE_INTEGER
  const gb = b.gameOrder ?? Number.MAX_SAFE_INTEGER
  if (ga !== gb) return ga - gb
  return a.name.localeCompare(b.name)
}

export default function BattleBPManageTab() {
  const {
    ninjas, scrolls, summons, counters, blindPickOrder, setBlindPickOrder,
    updateNinjaBlindPick, addCounter, updateCounter, deleteCounter,
  } = useData()

  const [searchNinja, setSearchNinja] = useState('')
  const [selectedNinjaId, setSelectedNinjaId] = useState<string>('')
  const [selectedCounterId, setSelectedCounterId] = useState<string>('')
  const [form, setForm] = useState<{
    counterNinjaIds: string[]
    counterScrollIds: string[]
    counterSummonIds: string[]
    counterNinjaScores: Record<string, number>
  }>({ counterNinjaIds: [], counterScrollIds: [], counterSummonIds: [], counterNinjaScores: {} })

  const [searchCounterNinja, setSearchCounterNinja] = useState('')
  const [searchCounterScroll, setSearchCounterScroll] = useState('')
  const [searchCounterSummon, setSearchCounterSummon] = useState('')
  const [searchConfigNinja, setSearchConfigNinja] = useState('')
  // 默认标签页改为克制关系配置
  const [currentTab, setCurrentTab] = useState('counter-config')

  // ✨ 新增：取消梯度排行开关（默认关闭=梯度视图；打开=整体按游戏内编号平铺）
  const [flatMode, setFlatMode] = useState(false)

  // 克制数据编辑：左侧三条导航当前选中的小页
  const [counterPanel, setCounterPanel] = useState<'ninja' | 'scroll' | 'summon'>('ninja')

  // 当前忍者对应的克制关系
  const currentCounter = useMemo(() => {
    return counters.find(c => c.ninjaId === selectedNinjaId)
  }, [counters, selectedNinjaId])

  // 初始化表单
  useEffect(() => {
    if (currentCounter) {
      setForm({
        counterNinjaIds: currentCounter.counterNinjaIds || [],
        counterScrollIds: currentCounter.counterScrollIds || [],
        counterSummonIds: currentCounter.counterSummonIds || [],
        counterNinjaScores: currentCounter.counterNinjaScores || {},
      })
      setSelectedCounterId(currentCounter.id)
    } else {
      setForm({ counterNinjaIds: [], counterScrollIds: [], counterSummonIds: [], counterNinjaScores: {} })
      setSelectedCounterId('')
    }
    setSearchCounterNinja('')
    setSearchCounterScroll('')
    setSearchCounterSummon('')
  }, [currentCounter, selectedNinjaId])

  // 手动排序
  const handleSortByScore = () => {
    setForm(prev => {
      const sorted = [...prev.counterNinjaIds].sort((a, b) => (prev.counterNinjaScores[b] ?? 0) - (prev.counterNinjaScores[a] ?? 0))
      return { ...prev, counterNinjaIds: sorted }
    })
  }

  // 重置所有分数为0
  const handleResetScores = () => {
    setForm(prev => {
      const newScores: Record<string, number> = {}
      prev.counterNinjaIds.forEach(id => { newScores[id] = 0 })
      return { ...prev, counterNinjaScores: newScores }
    })
  }

  // 该忍者与当前配置忍者是否相互克制：该忍者记录中被当前忍者克制（当前忍者克制该忍者）
  const isMutualWith = (ninjaId: string) => {
    return (counters.find(c => c.ninjaId === ninjaId)?.counterNinjaIds.includes(selectedNinjaId) ?? false)
  }

  // 添加/移除忍者
  const toggleNinja = (id: string) => {
    if (!form.counterNinjaIds.includes(id) && isMutualWith(id)) {
      toast.warning(`「${ninjas.find(n => n.id === id)?.name}」与「${selectedNinja?.name}」相互克制`)
    }
    setForm(prev => {
      const exists = prev.counterNinjaIds.includes(id)
      const newIds = exists ? prev.counterNinjaIds.filter(i => i !== id) : [...prev.counterNinjaIds, id]
      const newScores = { ...prev.counterNinjaScores }
      if (exists) {
        delete newScores[id]
      } else {
        newScores[id] = 0
      }
      return { ...prev, counterNinjaIds: newIds, counterNinjaScores: newScores }
    })
  }

  // 分数改变（滑条或输入框）
  const handleScoreChange = (id: string, value: number) => {
    setForm(prev => ({
      ...prev,
      counterNinjaScores: { ...prev.counterNinjaScores, [id]: Math.max(-50, Math.min(50, value)) }
    }))
  }

  // ----- 盲选位设置（保持不变） -----
  const filteredNinjas = useMemo(() => {
    if (!searchNinja) return ninjas
    return ninjas.filter(n => n.name.toLowerCase().includes(searchNinja.toLowerCase()))
  }, [ninjas, searchNinja])

  const sortedGroupedNinjas = useMemo(() => {
    const orderMap = new Map(blindPickOrder.map((id, idx) => [id, idx]))
    const sortByBlindOrder = (a: INinja, b: INinja) => {
      const ia = orderMap.has(a.id) ? orderMap.get(a.id)! : Infinity
      const ib = orderMap.has(b.id) ? orderMap.get(b.id)! : Infinity
      if (ia !== ib) return ia - ib
      return sortByGameOrder(a, b)
    }
    const sortByGameOrder = (a: INinja, b: INinja) => {
      const ga = a.gameOrder ?? Number.MAX_SAFE_INTEGER
      const gb = b.gameOrder ?? Number.MAX_SAFE_INTEGER
      if (ga !== gb) return ga - gb
      return a.name.localeCompare(b.name)
    }
    return TIER_ORDER.map(tier => {
      const tierNinjas = filteredNinjas.filter(n => n.tier === tier)
      if (tierNinjas.length === 0) return null
      const blind = tierNinjas.filter(n => n.blindPick === true)
      const sub = tierNinjas.filter(n => n.blindPick === 'sub')
      const nonBlind = tierNinjas.filter(n => !n.blindPick)
      blind.sort(sortByBlindOrder)
      sub.sort(sortByBlindOrder)
      nonBlind.sort(sortByGameOrder)
      return { tier, ninjas: [...blind, ...sub, ...nonBlind] }
    }).filter(Boolean) as { tier: string; ninjas: INinja[] }[]
  }, [filteredNinjas, blindPickOrder])

  const handleCycleBlind = useCallback((ninjaId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const target = ninjas.find(n => n.id === ninjaId)
    if (!target) return
    const current = target.blindPick === 'sub' ? 'sub' : target.blindPick ? 'blind' : 'none'
    const next: boolean | 'sub' = current === 'none' ? true : current === 'blind' ? 'sub' : false
    updateNinjaBlindPick(ninjaId, next)
    if (next) {
      const tier = target.tier
      setBlindPickOrder(prev => {
        if (prev.includes(ninjaId)) return prev
        const filtered = prev.filter(id => id !== ninjaId)
        const firstIdx = filtered.findIndex(id => {
          const n = ninjas.find(x => x.id === id)
          return n && n.blindPick && n.tier === tier
        })
        if (firstIdx !== -1) {
          return [...filtered.slice(0, firstIdx), ninjaId, ...filtered.slice(firstIdx)]
        }
        return [...filtered, ninjaId]
      })
    }
  }, [updateNinjaBlindPick, ninjas, setBlindPickOrder])

  const handleDragStartBlind = (e: React.DragEvent, ninjaId: string) => {
    e.dataTransfer.setData('text/plain', ninjaId)
    e.dataTransfer.effectAllowed = 'move'
  }
  const handleDragOverBlind = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }
  const handleDropBlind = (e: React.DragEvent, targetId: string, tier: string) => {
    e.preventDefault()
    const draggedId = e.dataTransfer.getData('text/plain')
    if (!draggedId || draggedId === targetId) return
    const group = sortedGroupedNinjas.find(g => g.tier === tier)
    if (!group) return
    const blindList = group.ninjas.filter(n => n.blindPick).map(n => n.id)
    const fromIdx = blindList.indexOf(draggedId)
    const toIdx = blindList.indexOf(targetId)
    if (fromIdx === -1 || toIdx === -1) return
    const newBlindList = [...blindList]
    newBlindList.splice(fromIdx, 1)
    newBlindList.splice(toIdx, 0, draggedId)
    setBlindPickOrder(prev => {
      const otherIds = prev.filter(id => !newBlindList.includes(id) || !ninjas.find(n => n.id === id)?.blindPick)
      const firstOther = otherIds.findIndex(id => {
        const n = ninjas.find(n => n.id === id)
        return n && n.blindPick && n.tier === tier
      })
      if (firstOther !== -1) {
        return [...otherIds.slice(0, firstOther), ...newBlindList, ...otherIds.slice(firstOther + 1)]
      } else {
        return [...otherIds, ...newBlindList]
      }
    })
  }

  // ----- 克制关系配置相关（忍者选择） -----
  // 克制忍者选择框：按梯度分组，组内按游戏内编号升序
  const groupedCounterNinjas = useMemo(() => {
    const kw = searchCounterNinja.trim().toLowerCase()
    const list = ninjas
      .filter(n => n.id !== selectedNinjaId)
      .filter(n => !kw || n.name.toLowerCase().includes(kw))
    return TIER_ORDER
      .map(tier => ({ tier, ninjas: list.filter(n => n.tier === tier).sort(sortByGameOrderAsc) }))
      .filter(g => g.ninjas.length > 0)
  }, [ninjas, selectedNinjaId, searchCounterNinja])

  const filteredCounterScrolls = useMemo(() => {
    const kw = searchCounterScroll.trim().toLowerCase()
    const list = kw ? scrolls.filter(s => s.name.toLowerCase().includes(kw)) : [...scrolls]
    return list.sort(sortByGameOrderAsc)
  }, [scrolls, searchCounterScroll])

  const filteredCounterSummons = useMemo(() => {
    const kw = searchCounterSummon.trim().toLowerCase()
    const list = kw ? summons.filter(s => s.name.toLowerCase().includes(kw)) : [...summons]
    return list.sort(sortByGameOrderAsc)
  }, [summons, searchCounterSummon])

  // ✨ 修改：克制关系配置的忍者选择列表
  // - 默认（flatMode=false）：按梯度分组，组内按游戏内编号升序
  // - 开启（flatMode=true）：取消梯度排行，整体按游戏内编号升序（平铺）
  const groupedNinjasForConfig = useMemo(() => {
    let list = ninjas
    if (searchConfigNinja.trim()) {
      list = ninjas.filter(n => n.name.toLowerCase().includes(searchConfigNinja.toLowerCase()))
    }
    const sortByGameOrder = (arr: typeof ninjas) =>
      [...arr].sort((a, b) => (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER))
    if (flatMode) {
      return [{ tier: null as string | null, ninjas: sortByGameOrder(list) }]
    }
    return TIER_ORDER.map(tier => ({
      tier,
      ninjas: sortByGameOrder(list.filter(n => n.tier === tier))
    })).filter(g => g.ninjas.length > 0)
  }, [ninjas, searchConfigNinja, flatMode])

  const selectedNinja = ninjas.find(n => n.id === selectedNinjaId)

  const handleSaveCounter = () => {
    if (!selectedNinjaId) return
    const data: IBPCounter = {
      id: selectedCounterId || Date.now().toString(),
      ninjaId: selectedNinjaId,
      counterNinjaIds: form.counterNinjaIds,
      counterScrollIds: form.counterScrollIds,
      counterSummonIds: form.counterSummonIds,
      counterNinjaScores: form.counterNinjaScores,
    }
    if (selectedCounterId) {
      updateCounter(selectedCounterId, data)
    } else {
      addCounter(data)
      setSelectedCounterId(data.id)
    }
    toast.success('克制关系已保存')
  }

  const handleDeleteCounter = () => {
    if (selectedCounterId) {
      deleteCounter(selectedCounterId)
      setSelectedCounterId('')
      setForm({ counterNinjaIds: [], counterScrollIds: [], counterSummonIds: [], counterNinjaScores: {} })
      setSelectedNinjaId('')
      toast.success('克制关系已删除')
    }
  }

  return (
    <Tabs value={currentTab} onValueChange={setCurrentTab}>
      <TabsList className="grid w-full max-w-md grid-cols-2">
        <TabsTrigger value="counter-config">克制关系配置</TabsTrigger>
        <TabsTrigger value="blind-pick">盲选位设置</TabsTrigger>
      </TabsList>

      {/* ========== 克制关系配置（分数滑块 + 输入框） ========== */}
      <TabsContent value="counter-config" className="mt-6">
        <Card>
          <CardContent className="p-4 space-y-4">
            {!selectedNinjaId ? (
              <>
                {/* ✨ 修改：搜索框与"取消梯度排行"开关同一行，开关在右上角 */}
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="relative max-w-xs flex-1">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={searchConfigNinja}
                      onChange={(e) => setSearchConfigNinja(e.target.value)}
                      placeholder="搜索忍者..."
                      className="pl-9"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Label htmlFor="bp-flat-toggle" className="text-sm cursor-pointer select-none">
                      取消梯度排行
                    </Label>
                    <Switch
                      id="bp-flat-toggle"
                      checked={flatMode}
                      onCheckedChange={setFlatMode}
                    />
                  </div>
                </div>

                {groupedNinjasForConfig.length === 0 ? (
                  <div className="text-sm text-muted-foreground text-center py-12">未找到忍者</div>
                ) : (
                  <div className="space-y-10">
                    {groupedNinjasForConfig.map(group => (
                      <div key={group.tier ?? '__flat__'}>
                        {/* ✨ 修改：平铺模式（取消梯度排行）不显示梯度标题 */}
                        {group.tier && (
                          <div className="flex items-center gap-3 mb-4">
                            <Badge variant="outline" className="text-sm font-bold px-3 py-1">{group.tier}</Badge>
                            <span className="text-sm text-muted-foreground">{group.ninjas.length} 位忍者</span>
                          </div>
                        )}
                        <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 md:gap-4">
                          {group.ninjas.map(ninja => (
                            <div
                              key={ninja.id}
                              className="cursor-pointer"
                              onClick={() => setSelectedNinjaId(ninja.id)}
                            >
                              <Card className="overflow-hidden border-border/40 bg-card/50 hover:bg-card/80 transition-colors aspect-square flex items-center justify-center p-1">
                                <Image src={ninja.imageUrl} alt={ninja.name} className="w-full h-full object-contain" />
                              </Card>
                              <p className="text-xs text-muted-foreground truncate text-center mt-1">{ninja.name}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="outline" className="text-sm px-3 py-1 flex items-center gap-2">
                    <Image src={selectedNinja?.imageUrl} alt={selectedNinja?.name} className="w-5 h-5 rounded object-cover" />
                    <span>{selectedNinja?.name}</span>
                  </Badge>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedNinjaId('')}>← 返回选择</Button>
                  <Button variant="destructive" size="sm" onClick={handleDeleteCounter}>删除配置</Button>
                </div>

                {/* 左侧三条导航 + 右侧对应小页 */}
                <div className="flex items-stretch gap-3 md:gap-4">
                  <div className="flex w-16 md:w-20 shrink-0 flex-col gap-2">
                    {([
                      { key: 'ninja' as const, label: '忍者', count: form.counterNinjaIds.length },
                      { key: 'summon' as const, label: '通灵', count: form.counterSummonIds.length },
                      { key: 'scroll' as const, label: '秘卷', count: form.counterScrollIds.length },
                    ]).map(item => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setCounterPanel(item.key)}
                        className={`flex flex-1 flex-col items-center justify-center gap-1 rounded-md border px-1 py-4 text-sm font-medium transition-colors ${
                          counterPanel === item.key
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border/40 bg-card/50 text-muted-foreground hover:bg-muted/60'
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className={`text-xs ${counterPanel === item.key ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                          已选 {item.count}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="min-w-0 flex-1 rounded-md border border-border/40 bg-muted/20 p-3 md:p-4">
                    {counterPanel === 'ninja' && (
                <div>
                  <Label>克制该忍者的忍者（点击添加/移除，调节分数）</Label>
                  <div className="relative mt-2 mb-2">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input value={searchCounterNinja} onChange={e => setSearchCounterNinja(e.target.value)} placeholder="搜索忍者..." className="pl-9" />
                  </div>
                  <div className="max-h-80 overflow-y-auto mt-2 space-y-4">
                    {groupedCounterNinjas.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">未找到忍者</p>
                    ) : (
                      groupedCounterNinjas.map(group => (
                        <div key={group.tier}>
                          <div className="mb-2 flex items-center gap-2">
                            <Badge variant="outline" className="text-xs font-bold px-2 py-0.5">{group.tier}</Badge>
                            <span className="text-xs text-muted-foreground">{group.ninjas.length}</span>
                          </div>
                          <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2">
                            {group.ninjas.map(n => {
                              const selected = form.counterNinjaIds.includes(n.id)
                              const mutual = isMutualWith(n.id)
                              return (
                                <button
                                  type="button"
                                  key={n.id}
                                  title={n.name}
                                  onClick={() => toggleNinja(n.id)}
                                  className={`relative aspect-square overflow-hidden rounded-md border transition-all ${
                                    selected ? 'border-primary ring-2 ring-primary' : 'border-border/40 hover:border-primary/60'
                                  }`}
                                >
                                  <Image src={n.imageUrl} alt={n.name} className="w-full h-full object-cover" />
                                  {mutual && (
                                    <span
                                      className={`absolute right-0 top-0 rounded-bl-md px-1 text-[10px] font-bold leading-4 text-white ${
                                        selected ? 'bg-amber-500' : 'bg-primary'
                                      }`}
                                    >
                                      {selected ? '互克' : '克制'}
                                    </span>
                                  )}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {form.counterNinjaIds.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs">已选克制忍者</Label>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={handleResetScores} className="h-7 text-xs">
                            <RotateCcw className="size-3 mr-1" /> 分数归零
                          </Button>
                          <Button variant="outline" size="sm" onClick={handleSortByScore} className="h-7 text-xs">
                            <ArrowUpDown className="size-3 mr-1" /> 按分数排序
                          </Button>
                        </div>
                      </div>
                      {form.counterNinjaIds.map((id) => {
                        const nin = ninjas.find(n => n.id === id)
                        if (!nin) return null
                        const score = form.counterNinjaScores[id] ?? 0
                        return (
                          <div
                            key={id}
                            className="flex items-center gap-3 bg-muted/40 rounded px-3 py-2"
                          >
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <div className="w-8 h-8 rounded overflow-hidden shrink-0 border border-border">
                                <Image src={nin.imageUrl} alt={nin.name} className="w-full h-full object-cover" />
                              </div>
                              <span className="text-sm truncate">{nin.name}</span>
                              {isMutualWith(id) && (
                                <span className="text-[10px] font-bold bg-amber-500/20 text-amber-600 rounded px-1 shrink-0">互克</span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <input
                                type="range"
                                min={-50}
                                max={50}
                                value={score}
                                onChange={(e) => handleScoreChange(id, Number(e.target.value))}
                                className="w-32 h-2 accent-primary cursor-pointer"
                              />
                              <Input
                                type="number"
                                min={-50}
                                max={50}
                                value={score}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10)
                                  if (!isNaN(val)) handleScoreChange(id, val)
                                }}
                                className="w-16 h-7 text-xs text-center [&::-webkit-inner-spin-button]:appearance-none"
                              />
                              <span
                                className={`text-xs font-bold w-10 text-right ${
                                  score > 0 ? 'text-green-500' : score < 0 ? 'text-red-500' : 'text-muted-foreground'
                                }`}
                              >
                                {score > 0 ? `+${score}` : score}
                              </span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
                    )}

                    {counterPanel === 'scroll' && (
                <div>
                  <Label>克制该忍者的秘卷（可多选）</Label>
                  <div className="mt-2">
                    <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 gap-2">
                      {filteredCounterScrolls.map(s => {
                        const selected = form.counterScrollIds.includes(s.id)
                        return (
                          <button
                            type="button"
                            key={s.id}
                            title={s.name}
                            onClick={() => setForm(prev => ({
                              ...prev,
                              counterScrollIds: prev.counterScrollIds.includes(s.id)
                                ? prev.counterScrollIds.filter(i => i !== s.id)
                                : [...prev.counterScrollIds, s.id]
                            }))}
                            className={`aspect-square rounded-md p-[3px] transition-all ${
                              selected ? 'bg-primary' : 'bg-transparent hover:bg-muted/60'
                            }`}
                          >
                            <span className="block h-full w-full overflow-hidden rounded-full">
                              <Image src={s.imageUrl} alt={s.name} className="w-full h-full object-cover" />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                    )}

                    {counterPanel === 'summon' && (
                <div>
                  <Label>克制该忍者的通灵兽（可多选）</Label>
                  <div className="mt-2">
                    <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 gap-2">
                      {filteredCounterSummons.map(s => {
                        const selected = form.counterSummonIds.includes(s.id)
                        return (
                          <button
                            type="button"
                            key={s.id}
                            title={s.name}
                            onClick={() => setForm(prev => ({
                              ...prev,
                              counterSummonIds: prev.counterSummonIds.includes(s.id)
                                ? prev.counterSummonIds.filter(i => i !== s.id)
                                : [...prev.counterSummonIds, s.id]
                            }))}
                            className={`aspect-square rounded-md p-[3px] transition-all ${
                              selected ? 'bg-primary' : 'bg-transparent hover:bg-muted/60'
                            }`}
                          >
                            <span className="block h-full w-full overflow-hidden rounded-full">
                              <Image src={s.imageUrl} alt={s.name} className="w-full h-full object-cover" />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
                    )}
                  </div>
                </div>

                <Button onClick={handleSaveCounter}>
                  <Save className="size-4 mr-1" /> 保存克制关系
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* ========== 盲选位设置 ========== */}
      <TabsContent value="blind-pick" className="mt-6">
        <Card>
          <CardContent className="p-4">
            <div className="space-y-6">
              <div className="relative max-w-xs">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={searchNinja} onChange={e => setSearchNinja(e.target.value)} placeholder="搜索忍者..." className="pl-9" />
              </div>

              {sortedGroupedNinjas.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-12">未找到忍者</div>
              ) : (
                <div className="space-y-10">
                  {sortedGroupedNinjas.map(group => (
                    <div key={group.tier}>
                      <div className="flex items-center gap-3 mb-4">
                        <Badge variant="outline" className="text-sm font-bold px-3 py-1">{group.tier}</Badge>
                        <span className="text-sm text-muted-foreground">{group.ninjas.length} 位忍者</span>
                      </div>
                      <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 md:gap-4">
                        {group.ninjas.map(ninja => {
                          const blindState = ninja.blindPick === 'sub' ? 'sub' : ninja.blindPick ? 'blind' : 'none'
                          const stateLabel = blindState === 'blind' ? '盲选位' : blindState === 'sub' ? '次盲选位' : '非盲选'
                          return (
                          <div
                            key={ninja.id}
                            draggable={!!ninja.blindPick}
                            onDragStart={ninja.blindPick ? (e) => handleDragStartBlind(e, ninja.id) : undefined}
                            onDragOver={ninja.blindPick ? handleDragOverBlind : undefined}
                            onDrop={ninja.blindPick ? (e) => handleDropBlind(e, ninja.id, group.tier) : undefined}
                            className={`relative cursor-pointer group ${ninja.blindPick ? 'cursor-grab active:cursor-grabbing' : ''}`}
                          >
                            <Card className="overflow-hidden border-border/40 bg-card/50 hover:bg-card/80 transition-colors aspect-square flex items-center justify-center p-1 relative">
                              <Image src={ninja.imageUrl} alt={ninja.name} className="w-full h-full object-contain" />
                              <div className="absolute top-0.5 right-0.5 z-10">
                                <button
                                  type="button"
                                  onClick={(e) => handleCycleBlind(ninja.id, e)}
                                  title={`点击切换：非盲选 → 盲选位 → 次盲选位 → 非盲选。当前：${stateLabel}`}
                                  className={`h-4 min-w-4 rounded px-1 flex items-center justify-center text-[9px] font-bold leading-none border transition-colors ${
                                    blindState === 'blind'
                                      ? 'bg-primary text-primary-foreground border-primary'
                                      : blindState === 'sub'
                                        ? 'bg-amber-500 text-white border-amber-500'
                                        : 'bg-background/70 text-muted-foreground/70 border-border hover:border-primary/60'
                                  }`}
                                >
                                  {blindState === 'blind' ? '盲' : blindState === 'sub' ? '次盲' : '非'}
                                </button>
                              </div>
                            </Card>
                            <p className="text-xs text-muted-foreground truncate text-center mt-1">{ninja.name}</p>
                          </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
