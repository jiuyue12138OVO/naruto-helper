import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import { Plus, Pencil, Trash2, Swords, ArrowUpDown, Search, X, LayoutGrid, Table2, Layers, Check, Gamepad2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import ImageUpload from '@/components/ImageUpload'
import { useData } from '@/contexts/DataContext'
import { INinja } from '@/data/ninjas'
import { Switch } from '@/components/ui/switch' // ✨ 新增：开关组件
import { cn, getAcquisitionList } from '@/lib/utils'
import { TIER_COLORS } from '@/lib/tierColors'
import { Image } from '@/components/ui/image'

const TIER_OPTIONS = ['天王', '伪天王', 't0顶', 't0上', 't0中', 't0下', '准t0', 't1', '准t1', 't2', 't3', '...']
const TIER_ORDER = Object.fromEntries(TIER_OPTIONS.map((t, i) => [t, i]))
const RATING_OPTIONS = ['S', 'A', 'B', 'C']

const DEFAULT_IMG = ''

interface FormData {
  name: string
  tier: INinja['tier']
  rating: INinja['rating']
  tags: string[]
  imageUrl: string
  acquisition: string[]
}

const EMPTY_FORM: FormData = {
  name: '',
  tier: 't0下',
  rating: 'B',
  tags: [],
  imageUrl: DEFAULT_IMG,
  acquisition: [],
}

type SortField = 'name' | 'tier' | 'rating'
type SortOrder = 'asc' | 'desc'

export default function NinjaManageTab() {
  const {
    ninjas,
    addNinja,
    updateNinja,
    updateNinjasBatch,
    deleteNinja,
    ninjaTags,
    addNinjaTag,
    removeNinjaTag,
    acquisitionOptions,
    addAcquisitionOption,
    removeAcquisitionOption,
  } = useData()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const [searchKeyword, setSearchKeyword] = useState('')
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')

  const [newTagName, setNewTagName] = useState('')
  const [tagToDelete, setTagToDelete] = useState<string | null>(null)
  const [newAcquisition, setNewAcquisition] = useState('')
  const [acquisitionToDelete, setAcquisitionToDelete] = useState<string | null>(null)

  const [currentTab, setCurrentTab] = useState('grid')

  const [gridSearchKeyword, setGridSearchKeyword] = useState('')

  // ✨ 新增：按趋势分开的已应用快照（只有点击"更新"后才会刷新）
  const [trendOrderSnapshot, setTrendOrderSnapshot] = useState<Record<string, string[]>>({})

  // ✨ 新增：按趋势分开开关（默认关闭=保持数据顺序；打开=每梯度内下降、上升、无趋势依次排列）
  const [splitByTrend, setSplitByTrend] = useState(false)

  // ---------- 批量管理状态 ----------
  const [batchDialogOpen, setBatchDialogOpen] = useState(false)
  const [batchAttr, setBatchAttr] = useState<'tags' | 'acquisition'>('tags')
  const [batchTagValue, setBatchTagValue] = useState('')
  const [batchAcquisitionValue, setBatchAcquisitionValue] = useState('')
  const [batchSelectedIds, setBatchSelectedIds] = useState<Set<string>>(new Set())
  const [batchOriginalIds, setBatchOriginalIds] = useState<Set<string>>(new Set())
  const [batchSearchKeyword, setBatchSearchKeyword] = useState('')

  // ---------- 编序分页状态 ----------
  // 每个评级对应一个 id 顺序数组
  const [orderState, setOrderState] = useState<Record<string, string[]>>({ S: [], A: [], B: [], C: [] })
  const dragOrderRef = useRef<{ rating: string; index: number } | null>(null)

  // 初始化编序视图（按 gameOrder 排序）
  useEffect(() => {
    const map: Record<string, INinja[]> = { S: [], A: [], B: [], C: [] }
    ninjas.forEach(n => {
      if (map[n.rating]) map[n.rating].push(n)
    })
    const newState: Record<string, string[]> = {}
    ;['S', 'A', 'B', 'C'].forEach(r => {
      map[r].sort((a, b) => (a.gameOrder ?? Infinity) - (b.gameOrder ?? Infinity))
      newState[r] = map[r].map(n => n.id)
    })
    setOrderState(newState)
  }, [ninjas])

  // 拖动：开始
  const handleOrderDragStart = (rating: string, index: number) => {
    dragOrderRef.current = { rating, index }
  }

  const handleOrderDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleOrderDrop = (rating: string, targetIndex: number) => {
    const src = dragOrderRef.current
    if (!src || src.rating !== rating) return
    const fromIdx = src.index
    if (fromIdx === targetIndex) return

    const newState = (() => {
      const arr = [...(orderState[rating] || [])]
      const [moved] = arr.splice(fromIdx, 1)
      arr.splice(targetIndex, 0, moved)
      return { ...orderState, [rating]: arr }
    })()

    setOrderState(newState)
    saveGameOrder(newState)
    dragOrderRef.current = null
  }

  // 将 orderState 一次性批量写入每个忍者的 gameOrder
  const saveGameOrder = useCallback((state: Record<string, string[]>) => {
    const updates: Record<string, Partial<INinja>> = {}
    let counter = 1
    ;['S', 'A', 'B', 'C'].forEach(r => {
      (state[r] || []).forEach(id => {
        updates[id] = { gameOrder: counter++ }
      })
    })
    updateNinjasBatch(updates)
  }, [updateNinjasBatch])

  // 手动保存按钮（备用）
  const handleSaveOrder = () => {
    saveGameOrder(orderState)
  }

  const handleAddTag = () => {
    const tag = newTagName.trim()
    if (tag && !ninjaTags.includes(tag)) {
      addNinjaTag(tag)
    }
    setNewTagName('')
  }

  const handleAddAcquisition = () => {
    const option = newAcquisition.trim()
    if (option && !acquisitionOptions.includes(option)) {
      addAcquisitionOption(option)
    }
    setNewAcquisition('')
  }

  const handleToggleTrend = useCallback((ninjaId: string) => {
    const ninja = ninjas.find(n => n.id === ninjaId)
    if (!ninja) return
    const nextTrend = ninja.trend === 'up' ? 'down' : (ninja.trend === 'down' ? undefined : 'up')
    updateNinja(ninjaId, { trend: nextTrend })
  }, [ninjas, updateNinja])

  const filteredAndSorted = useMemo(() => {
    let list = [...ninjas]

    if (searchKeyword.trim()) {
      const kw = searchKeyword.trim().toLowerCase()
      list = list.filter((n) =>
        n.name.toLowerCase().includes(kw) ||
        n.tags.some(tag => tag.toLowerCase().includes(kw)) ||
        getAcquisitionList(n.acquisition).join(' ').toLowerCase().includes(kw)
      )
    }

    list.sort((a, b) => {
      let valA: string | number = ''
      let valB: string | number = ''

      if (sortField === 'name') {
        valA = a.name
        valB = b.name
      } else if (sortField === 'tier') {
        valA = TIER_ORDER[a.tier] ?? 99
        valB = TIER_ORDER[b.tier] ?? 99
      } else if (sortField === 'rating') {
        const ratingOrder: Record<string, number> = { S: 0, A: 1, B: 2, C: 3 }
        valA = ratingOrder[a.rating] ?? 99
        valB = ratingOrder[b.rating] ?? 99
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

    return list
  }, [ninjas, searchKeyword, sortField, sortOrder])

  // ✨ 新增：点击"更新"时，将当前数据按趋势排序并写入快照（之后不再随趋势变化实时更新）
  const applyTrendSplit = useCallback(() => {
    const trendOrder: Record<string, number> = { down: 0, up: 1 }
    const snapshot: Record<string, string[]> = {}
    TIER_OPTIONS.forEach(tier => {
      const list = ninjas.filter(n => n.tier === tier)
      list.sort((a, b) => {
        const ta = a.trend ? trendOrder[a.trend] ?? 2 : 2
        const tb = b.trend ? trendOrder[b.trend] ?? 2 : 2
        if (ta !== tb) return ta - tb
        return (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER)
      })
      snapshot[tier] = list.map(n => n.id)
    })
    setTrendOrderSnapshot(snapshot)
  }, [ninjas])

  // ✨ 新增：打开"按趋势分开"时立即生成一次快照；之后只有点击"更新"按钮才刷新
  useEffect(() => {
    if (!splitByTrend) return
    const trendOrder: Record<string, number> = { down: 0, up: 1 }
    const snapshot: Record<string, string[]> = {}
    TIER_OPTIONS.forEach(tier => {
      const list = ninjas.filter(n => n.tier === tier)
      list.sort((a, b) => {
        const ta = a.trend ? trendOrder[a.trend] ?? 2 : 2
        const tb = b.trend ? trendOrder[b.trend] ?? 2 : 2
        if (ta !== tb) return ta - tb
        return (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER)
      })
      snapshot[tier] = list.map(n => n.id)
    })
    setTrendOrderSnapshot(snapshot)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splitByTrend])

  // ✨ 修改：梯度视图分组
  // - 默认（splitByTrend=false）：保持数据原顺序
  // - 开启（splitByTrend=true）：按已应用快照顺序排列（点击"更新"后才刷新）
  const groupedNinjas = useMemo(() => {
    let list = ninjas
    if (gridSearchKeyword.trim()) {
      list = ninjas.filter(n => n.name.toLowerCase().includes(gridSearchKeyword.toLowerCase()))
    }
    return TIER_OPTIONS.map(tier => {
      let tierNinjas = list.filter(n => n.tier === tier)
      if (splitByTrend) {
        const orderMap = new Map((trendOrderSnapshot[tier] || []).map((id, idx) => [id, idx]))
        tierNinjas = [...tierNinjas].sort((a, b) => {
          const ia = orderMap.has(a.id) ? orderMap.get(a.id)! : Infinity
          const ib = orderMap.has(b.id) ? orderMap.get(b.id)! : Infinity
          return ia - ib
        })
      } else {
        // 默认：每梯度按游戏内编号升序，缺失编号的排最后
        tierNinjas = [...tierNinjas].sort((a, b) =>
          (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER)
        )
      }
      return { tier, ninjas: tierNinjas }
    })
  }, [ninjas, gridSearchKeyword, splitByTrend, trendOrderSnapshot])

  const batchGroupedNinjas = useMemo(() => {
    let list = ninjas
    if (batchSearchKeyword.trim()) {
      list = ninjas.filter(n => n.name.toLowerCase().includes(batchSearchKeyword.toLowerCase()))
    }
    return TIER_OPTIONS.map(tier => ({
      tier,
      ninjas: list
        .filter(n => n.tier === tier)
        .sort((a, b) =>
          (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER)
        ),
    })).filter(g => g.ninjas.length > 0)
  }, [ninjas, batchSearchKeyword])

  useEffect(() => {
    if (!batchDialogOpen) return
    const original = new Set<string>()
    ninjas.forEach(n => {
      if (batchAttr === 'tags') {
        if (batchTagValue && n.tags?.includes(batchTagValue)) original.add(n.id)
      } else {
        if (batchAcquisitionValue && getAcquisitionList(n.acquisition).includes(batchAcquisitionValue)) original.add(n.id)
      }
    })
    setBatchOriginalIds(original)
    setBatchSelectedIds(new Set(original))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchDialogOpen, batchAttr, batchTagValue, batchAcquisitionValue])

  const toggleBatchSelect = (id: string) => {
    setBatchSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleBatchSelectAll = (ids: string[], checked: boolean) => {
    setBatchSelectedIds(prev => {
      const next = new Set(prev)
      if (checked) ids.forEach(id => next.add(id))
      else ids.forEach(id => next.delete(id))
      return next
    })
  }

  const handleBatchSave = () => {
    if (batchSelectedIds.size === 0 && batchOriginalIds.size === 0) {
      setBatchDialogOpen(false)
      return
    }
    const toAdd: string[] = []
    batchSelectedIds.forEach(id => { if (!batchOriginalIds.has(id)) toAdd.push(id) })
    const toRemove: string[] = []
    batchOriginalIds.forEach(id => { if (!batchSelectedIds.has(id)) toRemove.push(id) })

    toAdd.forEach(id => {
      const ninja = ninjas.find(n => n.id === id)
      if (!ninja) return
      if (batchAttr === 'tags') {
        if (batchTagValue && !ninja.tags?.includes(batchTagValue)) {
          updateNinja(id, { tags: [...(ninja.tags || []), batchTagValue] })
        }
      } else {
        if (batchAcquisitionValue) {
          const current = getAcquisitionList(ninja.acquisition)
          if (!current.includes(batchAcquisitionValue)) {
            updateNinja(id, { acquisition: [...current, batchAcquisitionValue] })
          }
        }
      }
    })

    toRemove.forEach(id => {
      const ninja = ninjas.find(n => n.id === id)
      if (!ninja) return
      if (batchAttr === 'tags') {
        if (batchTagValue) {
          updateNinja(id, { tags: (ninja.tags || []).filter(t => t !== batchTagValue) })
        }
      } else {
        if (batchAcquisitionValue) {
          const current = getAcquisitionList(ninja.acquisition)
          if (current.includes(batchAcquisitionValue)) {
            const next = current.filter(a => a !== batchAcquisitionValue)
            updateNinja(id, { acquisition: next.length > 0 ? next : undefined })
          }
        }
      }
    })

    setBatchDialogOpen(false)
    setBatchSelectedIds(new Set())
    setBatchOriginalIds(new Set())
  }

  const openBatchDialog = () => {
    setBatchAttr('tags')
    setBatchTagValue(ninjaTags[0] || '')
    setBatchAcquisitionValue(acquisitionOptions[0] || '')
    setBatchSelectedIds(new Set())
    setBatchOriginalIds(new Set())
    setBatchSearchKeyword('')
    setBatchDialogOpen(true)
  }

  const handleGridDragStart = (e: React.DragEvent, ninjaId: string) => {
    e.dataTransfer.setData('text/plain', ninjaId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleGridDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleGridDrop = (e: React.DragEvent, newTier: string) => {
    e.preventDefault()
    const ninjaId = e.dataTransfer.getData('text/plain')
    if (!ninjaId) return
    const ninja = ninjas.find(n => n.id === ninjaId)
    if (ninja && ninja.tier !== newTier) {
      updateNinja(ninjaId, { tier: newTier as INinja['tier'] })
    }
  }

  function openAdd() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setDialogOpen(true)
  }

  function openEdit(ninja: INinja) {
    setEditingId(ninja.id)
    setForm({
      name: ninja.name,
      tier: ninja.tier,
      rating: ninja.rating,
      tags: ninja.tags || [],
      imageUrl: ninja.imageUrl || '',
      acquisition: getAcquisitionList(ninja.acquisition),
    })
    setErrors({})
    setDialogOpen(true)
  }

  function validate(): boolean {
    const e: typeof errors = {}
    if (!form.name.trim()) e.name = '名称不能为空'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit() {
    if (!validate()) return
    const data: INinja = {
      id: editingId || Date.now().toString(),
      name: form.name.trim(),
      tier: form.tier,
      rating: form.rating,
      tags: form.tags,
      imageUrl: form.imageUrl.trim() || DEFAULT_IMG,
      acquisition: form.acquisition.length > 0 ? form.acquisition : undefined,
    }
    if (editingId) {
      updateNinja(editingId, data)
    } else {
      addNinja(data)
    }
    setDialogOpen(false)
  }

  function handleDelete() {
    if (deleteId) {
      deleteNinja(deleteId)
      setDeleteId(null)
    }
  }

  function handleDeleteTagConfirm() {
    if (tagToDelete) {
      removeNinjaTag(tagToDelete)
      setTagToDelete(null)
    }
  }

  function handleDeleteAcquisitionConfirm() {
    if (acquisitionToDelete) {
      removeAcquisitionOption(acquisitionToDelete)
      setAcquisitionToDelete(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <p className="text-sm text-muted-foreground">共 {ninjas.length} 位忍者</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={openBatchDialog} className="gap-1.5">
            <Layers className="size-4" />
            批量管理
          </Button>
          <Button size="sm" onClick={openAdd} className="gap-1.5">
            <Plus className="size-4" />
            新增忍者
          </Button>
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={setCurrentTab}>
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="grid" className="gap-1.5">
            <LayoutGrid className="size-4" />
            梯度视图
          </TabsTrigger>
          <TabsTrigger value="table" className="gap-1.5">
            <Table2 className="size-4" />
            表格模式
          </TabsTrigger>
          <TabsTrigger value="order" className="gap-1.5">
            <Gamepad2 className="size-4" />
            编序
          </TabsTrigger>
        </TabsList>

        {/* 梯度视图 */}
        <TabsContent value="grid" className="mt-6">
          {/* ✨ 修改：搜索框与"按趋势分开"开关同一行，开关在右上角 */}
          <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
            <div className="relative max-w-xs flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={gridSearchKeyword}
                onChange={(e) => setGridSearchKeyword(e.target.value)}
                placeholder="搜索忍者..."
                className="pl-9"
              />
              {gridSearchKeyword && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute! right-1.5 top-1/2 h-7 w-7 -translate-y-1/2"
                  onClick={() => setGridSearchKeyword('')}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="ninja-trend-toggle" className="text-sm cursor-pointer select-none">
                  按趋势分开
                </Label>
                <Switch
                  id="ninja-trend-toggle"
                  checked={splitByTrend}
                  onCheckedChange={setSplitByTrend}
                />
              </div>
              {splitByTrend && (
                <Button size="sm" variant="outline" onClick={applyTrendSplit} className="gap-1">
                  <RefreshCw className="size-3.5" />
                  更新
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-10">
            {groupedNinjas.map(group => (
              <div
                key={group.tier}
                onDragOver={handleGridDragOver}
                onDrop={(e) => handleGridDrop(e, group.tier)}
                className={`rounded-lg border-2 border-dashed border-transparent hover:border-primary/30 transition-colors p-2`}
              >
                <div className="flex items-center gap-3 mb-4">
                  <Badge variant="outline" className={cn('text-sm font-bold px-3 py-1', TIER_COLORS[group.tier])}>
                    {group.tier}
                  </Badge>
                  <span className="text-sm text-muted-foreground">{group.ninjas.length} 位忍者</span>
                </div>

                {group.ninjas.length === 0 ? (
                  <div className="text-sm text-muted-foreground text-center py-8">拖拽忍者到此梯度</div>
                ) : (
                  <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 md:gap-4">
                    {group.ninjas.map(ninja => (
                      <div
                        key={ninja.id}
                        draggable
                        onDragStart={(e) => handleGridDragStart(e, ninja.id)}
                        className="cursor-grab active:cursor-grabbing group relative"
                      >
                        <Card className="overflow-hidden border-border/40 bg-card/50 hover:bg-card/80 transition-colors aspect-square flex items-center justify-center p-1 relative">
                          <Image src={ninja.imageUrl} alt={ninja.name} className="w-full h-full object-contain" />
                          <button
                            className={`absolute bottom-1 left-1 z-10 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold bg-background/60 backdrop-blur-sm transition-colors ${
                              ninja.trend === 'up' ? 'text-red-500' : ninja.trend === 'down' ? 'text-green-500' : 'text-muted-foreground/60'
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleTrend(ninja.id);
                            }}
                            title="点击切换升降标记"
                          >
                            {ninja.trend === 'up' ? '▲' : ninja.trend === 'down' ? '▼' : '●'}
                          </button>
                        </Card>
                        <p className="text-xs text-muted-foreground truncate text-center mt-1">{ninja.name}</p>
                        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="icon"
                            variant="secondary"
                            className="h-6 w-6 rounded-full"
                            onClick={() => openEdit(ninja)}
                          >
                            <Pencil className="size-3" />
                          </Button>
                          <Button
                            size="icon"
                            variant="destructive"
                            className="h-6 w-6 rounded-full"
                            onClick={() => setDeleteId(ninja.id)}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </TabsContent>

        {/* 表格模式 */}
        <TabsContent value="table" className="mt-6">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索名称、标签或获取方式..."
                className="pl-9 pr-9"
              />
              {searchKeyword && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute! right-1.5 top-1/2 h-7 w-7 -translate-y-1/2"
                  onClick={() => setSearchKeyword('')}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            <Select value={sortField} onValueChange={(v) => setSortField(v as SortField)}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">名称</SelectItem>
                <SelectItem value="tier">T级</SelectItem>
                <SelectItem value="rating">评级</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
              title={sortOrder === 'asc' ? '升序' : '降序'}
            >
              <ArrowUpDown className="size-4" />
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="w-full overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="whitespace-nowrap">名称</TableHead>
                      <TableHead className="whitespace-nowrap w-[80px]">T级</TableHead>
                      <TableHead className="whitespace-nowrap w-[60px]">评级</TableHead>
                      <TableHead className="whitespace-nowrap w-[100px]">获取方式</TableHead>
                      <TableHead className="whitespace-nowrap w-[80px]">编号</TableHead>
                      <TableHead className="whitespace-nowrap">定位</TableHead>
                      <TableHead className="whitespace-nowrap text-right w-[120px]">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAndSorted.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-12">
                          <Swords className="size-8 mx-auto mb-2 opacity-30" />
                          暂无匹配的忍者
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAndSorted.map((n) => (
                        <TableRow key={n.id}>
                          <TableCell className="font-medium">
                            <span className="block truncate max-w-[200px]">{n.name}</span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn('text-xs font-bold', TIER_COLORS[n.tier])}
                            >
                              {n.tier}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">
                              {n.rating}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {getAcquisitionList(n.acquisition).length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {getAcquisitionList(n.acquisition).map(a => (
                                  <Badge key={a} variant="outline" className="text-xs">{a}</Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="text-xs font-mono text-muted-foreground">
                              {n.gameOrder ?? '-'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {n.tags?.map(tag => (
                                <Badge key={tag} variant="outline" className="text-xs px-1.5 py-0">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8"
                                onClick={() => openEdit(n)}
                              >
                                <Pencil className="size-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => setDeleteId(n.id)}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 编序分页 */}
        <TabsContent value="order" className="mt-6">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <p className="text-sm text-muted-foreground">
              拖动忍者头像调整顺序，全局编号从 S→A→B→C 连续递增。拖动后自动保存。
            </p>
            <Button size="sm" variant="outline" onClick={handleSaveOrder}>
              重新编号
            </Button>
          </div>

          <div className="space-y-10">
            {(() => {
              // 计算每个评级的全局起始编号
              const ratings = ['S', 'A', 'B', 'C']
              const startMap: Record<string, number> = {}
              let cursor = 1
              ratings.forEach(r => {
                startMap[r] = cursor
                cursor += (orderState[r] || []).length
              })

              return ratings.map(rating => {
                const ids = orderState[rating] || []
                const startNum = startMap[rating]
                return (
                  <div key={rating}>
                    <div className="flex items-center gap-3 mb-4">
                      <Badge variant="secondary" className="text-sm font-bold px-3 py-1">{rating}</Badge>
                      <span className="text-sm text-muted-foreground">
                        {ids.length} 位忍者
                        {ids.length > 0 && (
                          <span className="ml-2 font-mono text-xs">
                            （编号 {startNum}–{startNum + ids.length - 1}）
                          </span>
                        )}
                      </span>
                    </div>
                    {ids.length === 0 ? (
                      <div className="text-sm text-muted-foreground text-center py-8 border-2 border-dashed border-border/40 rounded-lg">
                        暂无 {rating} 级忍者
                      </div>
                    ) : (
                      <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 xl:grid-cols-14 gap-2 md:gap-3">
                        {ids.map((id, index) => {
                          const ninja = ninjas.find(n => n.id === id)
                          if (!ninja) return null
                          const globalNum = startNum + index
                          return (
                            <div
                              key={id}
                              draggable
                              onDragStart={() => handleOrderDragStart(rating, index)}
                              onDragOver={handleOrderDragOver}
                              onDrop={() => handleOrderDrop(rating, index)}
                              className="cursor-grab active:cursor-grabbing group relative"
                            >
                              <Card className="overflow-hidden border-border/40 bg-card/50 hover:bg-card/80 transition-colors aspect-square flex items-center justify-center p-0.5 relative">
                                <Image src={ninja.imageUrl} alt={ninja.name} className="w-full h-full object-contain" />
                                <span className="absolute top-0.5 left-0.5 bg-background/70 backdrop-blur-sm text-[9px] font-mono rounded px-0.5 py-0 leading-tight text-muted-foreground">
                                  {globalNum}
                                </span>
                              </Card>
                              <p className="text-[10px] text-muted-foreground truncate text-center mt-0.5 leading-tight">{ninja.name}</p>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })
            })()}
          </div>
        </TabsContent>
      </Tabs>

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑忍者' : '新增忍者'}</DialogTitle>
            <DialogDescription>
              {editingId ? '修改忍者信息后点击保存' : '填写忍者信息后点击添加'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 overflow-y-auto flex-1 -mx-6 px-6">
            <div className="space-y-2">
              <Label htmlFor="ninja-name">
                名称 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ninja-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="如：秽土转生·解 宇智波斑"
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>T级 <span className="text-destructive">*</span></Label>
                <Select
                  value={form.tier}
                  onValueChange={(v) => setForm({ ...form, tier: v as INinja['tier'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIER_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>评级 <span className="text-destructive">*</span></Label>
                <Select
                  value={form.rating}
                  onValueChange={(v) => setForm({ ...form, rating: v as INinja['rating'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RATING_OPTIONS.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>获取方式（可多选）</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="输入新的获取方式"
                  value={newAcquisition}
                  onChange={(e) => setNewAcquisition(e.target.value)}
                  className="h-8 text-sm"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddAcquisition()
                  }}
                />
                <Button size="sm" variant="outline" onClick={handleAddAcquisition} disabled={!newAcquisition.trim()}>
                  <Plus className="size-4 mr-1" /> 添加
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-2">
                {acquisitionOptions.map((option) => {
                  const selected = form.acquisition.includes(option)
                  return (
                    <div key={option} className="flex items-center gap-1 group">
                      <button
                        type="button"
                        className={cn(
                          'flex-1 text-sm px-2 py-1 rounded border transition-colors text-left',
                          selected
                            ? 'bg-primary/10 border-primary text-primary font-medium'
                            : 'border-border/50 hover:border-border text-foreground'
                        )}
                        onClick={() => {
                          setForm({
                            ...form,
                            acquisition: selected
                              ? form.acquisition.filter(a => a !== option)
                              : [...form.acquisition, option],
                          })
                        }}
                      >
                        {option}
                      </button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation()
                          setAcquisitionToDelete(option)
                        }}
                        title="删除此获取方式"
                      >
                        <X className="size-3" />
                      </Button>
                    </div>
                  )
                })}
                {acquisitionOptions.length === 0 && (
                  <p className="col-span-3 text-xs text-muted-foreground">暂无获取方式，请添加</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label>定位（可多选）</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="输入新定位名称"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  className="h-8 text-sm"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddTag()
                  }}
                />
                <Button size="sm" variant="outline" onClick={handleAddTag} disabled={!newTagName.trim()}>
                  <Plus className="size-4 mr-1" /> 添加
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-2">
                {ninjaTags.map((tag) => {
                  const checked = form.tags.includes(tag)
                  return (
                    <div key={tag} className="flex items-center gap-1 group">
                      <label className="flex items-center gap-1.5 text-sm cursor-pointer flex-1">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => {
                            setForm({
                              ...form,
                              tags: checked
                                ? form.tags.filter((t) => t !== tag)
                                : [...form.tags, tag],
                            })
                          }}
                        />
                        {tag}
                      </label>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation()
                          setTagToDelete(tag)
                        }}
                        title="删除此标签"
                      >
                        <X className="size-3" />
                      </Button>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label>忍者图片（可选）</Label>
              <ImageUpload
                value={form.imageUrl}
                onChange={(base64) => setForm({ ...form, imageUrl: base64 })}
                defaultPlaceholder="上传忍者截图"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSubmit}>{editingId ? '保存' : '添加'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 批量管理对话框 */}
      <Dialog open={batchDialogOpen} onOpenChange={setBatchDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>批量管理</DialogTitle>
            <DialogDescription>
              选择要调整的属性值，已拥有该值的忍者会自动勾选。点击忍者可切换勾选状态，保存后将同步变更。
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-y-auto flex-1 -mx-6 px-6 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-muted-foreground">调整属性：</span>
              <div className="flex bg-muted rounded-lg p-1 gap-1">
                <button
                  onClick={() => setBatchAttr('tags')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${batchAttr === 'tags' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  定位
                </button>
                <button
                  onClick={() => setBatchAttr('acquisition')}
                  className={`px-3 py-1 text-sm rounded-md transition-colors ${batchAttr === 'acquisition' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  获取方式
                </button>
              </div>
            </div>

            {batchAttr === 'tags' && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-muted-foreground">选择定位：</span>
                <Select value={batchTagValue} onValueChange={setBatchTagValue}>
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="选择定位" />
                  </SelectTrigger>
                  <SelectContent>
                    {ninjaTags.map(tag => (
                      <SelectItem key={tag} value={tag}>{tag}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {ninjaTags.length === 0 && (
                  <span className="text-xs text-muted-foreground">暂无定位标签</span>
                )}
              </div>
            )}

            {batchAttr === 'acquisition' && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-muted-foreground">选择获取方式：</span>
                <Select value={batchAcquisitionValue} onValueChange={setBatchAcquisitionValue}>
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="选择获取方式" />
                  </SelectTrigger>
                  <SelectContent>
                    {acquisitionOptions.map(a => (
                      <SelectItem key={a} value={a}>{a}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {acquisitionOptions.length === 0 && (
                  <span className="text-xs text-muted-foreground">暂无获取方式</span>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={batchSearchKeyword}
                  onChange={(e) => setBatchSearchKeyword(e.target.value)}
                  placeholder="搜索忍者..."
                  className="pl-9"
                />
              </div>
              <span className="text-sm text-muted-foreground">已勾选 {batchSelectedIds.size} 位</span>
            </div>

            <div className="space-y-6">
              {batchGroupedNinjas.map(group => {
                const groupIds = group.ninjas.map(n => n.id)
                const allSelected = groupIds.every(id => batchSelectedIds.has(id))
                const someSelected = !allSelected && groupIds.some(id => batchSelectedIds.has(id))
                return (
                  <div key={group.tier}>
                    <div className="flex items-center gap-2 mb-2">
                      <Checkbox
                        checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                        onCheckedChange={(checked) => toggleBatchSelectAll(groupIds, checked === true)}
                      />
                      <Badge variant="outline" className={cn('text-sm font-bold px-2 py-0.5', TIER_COLORS[group.tier])}>
                        {group.tier}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{group.ninjas.length} 位</span>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-2">
                      {group.ninjas.map(ninja => {
                        const selected = batchSelectedIds.has(ninja.id)
                        return (
                          <div
                            key={ninja.id}
                            className={cn(
                              'cursor-pointer flex flex-col items-center gap-1 p-1 rounded-lg border-2 transition-all relative',
                              selected ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-muted/50'
                            )}
                            onClick={() => toggleBatchSelect(ninja.id)}
                          >
                            <div className="w-12 h-12 rounded-md overflow-hidden border bg-card relative">
                              <Image src={ninja.imageUrl} alt={ninja.name} className="w-full h-full object-cover" />
                              {selected && (
                                <div className="absolute inset-0 bg-primary/30 flex items-center justify-center">
                                  <Check className="size-5 text-primary-foreground" />
                                </div>
                              )}
                            </div>
                            <span className="text-xs text-center leading-tight truncate w-full">{ninja.name}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
              {batchGroupedNinjas.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">未找到忍者</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setBatchDialogOpen(false)}>取消</Button>
            <Button onClick={handleBatchSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除？</AlertDialogTitle>
            <AlertDialogDescription>
              删除后将无法恢复，确定要删除该忍者数据吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!tagToDelete} onOpenChange={(v) => !v && setTagToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除标签？</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除标签「{tagToDelete}」吗？此操作将从标签列表中移除该标签，但不会影响已拥有此标签的忍者数据。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTagConfirm}>确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!acquisitionToDelete} onOpenChange={(v) => !v && setAcquisitionToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除获取方式？</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除获取方式「{acquisitionToDelete}」吗？此操作将从选项中移除，但不会影响已有忍者的该属性数据。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAcquisitionConfirm}>确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
