import { useState, useMemo } from 'react'
import { Pencil, Trash2, Link2, X, Search, ArrowUpDown, ImageIcon, Table2, LayoutGrid, UserRound } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import { useData } from '@/contexts/DataContext'
import { IRecommendation } from '@/data/recommendations'
import { Image } from '@/components/ui/image'
import { Switch } from '@/components/ui/switch' // ✨ 新增：开关组件
import { cn } from '@/lib/utils'

const TIER_ORDER = ['天王', '伪天王', 't0顶', 't0上', 't0中', 't0下', '准t0', 't1', '准t1', 't2', 't3', '...']

const TIER_COLORS: Record<string, string> = {
  '天王': 'bg-red-500/10 text-red-500 border-red-500/20',
  '伪天王': 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  't0顶': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  't0上': 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  't0中': 'bg-green-500/10 text-green-500 border-green-500/20',
  't0下': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  '准t0': 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  't1': 'bg-slate-500/10 text-slate-500 border-slate-500/20',
  '准t1': 'bg-gray-400/10 text-gray-400 border-gray-400/20',
  't2': 'bg-neutral-500/10 text-neutral-500 border-neutral-500/20',
  't3': 'bg-zinc-500/10 text-zinc-500 border-zinc-500/20',
  '...': 'bg-stone-500/10 text-stone-500 border-stone-500/20',
}

interface ScrollEntry {
  scrollId: string
  scrollName: string
  priority: number
}

interface FormData {
  ninjaId: string
  ninjaName: string
  scrolls: ScrollEntry[]
}

const EMPTY_FORM: FormData = {
  ninjaId: '',
  ninjaName: '',
  scrolls: [],
}

type SortField = 'ninjaName'
type SortOrder = 'asc' | 'desc'

export default function RecommendationManageTab() {
  const {
    ninjas,
    scrolls,
    recommendations,
    addRecommendation,
    updateRecommendation,
    deleteRecommendation,
  } = useData()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormData>(EMPTY_FORM)
  const [errors, setErrors] = useState<{ ninja?: string; scrolls?: string }>({})

  const [deleteId, setDeleteId] = useState<string | null>(null)

  // 搜索和排序状态
  const [searchKeyword, setSearchKeyword] = useState('')
  const [sortField, setSortField] = useState<SortField>('ninjaName')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')

  // 密卷检索与拖动排序状态
  const [scrollSearchKeyword, setScrollSearchKeyword] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  // 当前显示模式：默认梯度视图
  const [currentTab, setCurrentTab] = useState('grid')

  // 梯度视图搜索关键词
  const [gridSearchKeyword, setGridSearchKeyword] = useState('')

  // ✨ 新增：取消梯度排行开关（默认关闭=梯度视图；打开=整体按游戏内编号平铺）
  const [flatMode, setFlatMode] = useState(false)

  // 忍者 id → 推荐记录
  const recByNinjaId = useMemo(() => {
    const map = new Map<string, IRecommendation>()
    recommendations.forEach(r => map.set(r.ninjaId, r))
    return map
  }, [recommendations])

  // 编辑入口统一由忍者卡片进入，表单忍者固定，不再需要待选列表

  // 过滤 + 排序后的推荐数据
  const filteredAndSorted = useMemo(() => {
    let list = [...recommendations]
    if (searchKeyword.trim()) {
      const kw = searchKeyword.trim().toLowerCase()
      list = list.filter((r) => r.ninjaName.toLowerCase().includes(kw))
    }
    list.sort((a, b) => {
      if (sortField === 'ninjaName') {
        const nameA = a.ninjaName
        const nameB = b.ninjaName
        if (nameA < nameB) return sortOrder === 'asc' ? -1 : 1
        if (nameA > nameB) return sortOrder === 'asc' ? 1 : -1
      }
      return 0
    })
    return list
  }, [recommendations, searchKeyword, sortField, sortOrder])

  // ✨ 修改：梯度视图
  // - 默认（flatMode=false）：按梯度分组，组内按游戏内编号升序
  // - 开启（flatMode=true）：取消梯度排行，整体按游戏内编号升序（平铺）
  const groupedNinjasForGrid = useMemo(() => {
    let list = ninjas
    if (gridSearchKeyword.trim()) {
      const kw = gridSearchKeyword.toLowerCase()
      list = list.filter(n => n.name.toLowerCase().includes(kw))
    }
    const sortByGameOrder = (arr: typeof ninjas) =>
      [...arr].sort((a, b) => (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER))
    if (flatMode) {
      return [{ tier: null as string | null, ninjas: sortByGameOrder(list) }]
    }
    return TIER_ORDER.map(tier => ({
      tier,
      ninjas: sortByGameOrder(list.filter(n => n.tier === tier)),
    })).filter(g => g.ninjas.length > 0)
  }, [ninjas, gridSearchKeyword, flatMode])

  // 过滤密卷列表，默认按游戏内密卷编号升序
  const filteredScrolls = useMemo(() => {
    const kw = scrollSearchKeyword.trim().toLowerCase()
    const list = kw ? scrolls.filter(s => s.name.toLowerCase().includes(kw)) : [...scrolls]
    return list.sort((a, b) =>
      (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER)
      || a.name.localeCompare(b.name)
    )
  }, [scrolls, scrollSearchKeyword])

  // 表单数组顺序即优先级，无需额外派生集合

  /** 从梯度视图直接为指定忍者新增推荐 */
  function openAddForNinja(ninjaId: string, ninjaName: string) {
    setEditingId(null)
    setForm({ ninjaId, ninjaName, scrolls: [] })
    setErrors({})
    setScrollSearchKeyword('')
    setDialogOpen(true)
  }

  function openEdit(rec: IRecommendation) {
    setEditingId(rec.id)
    setForm({
      ninjaId: rec.ninjaId,
      ninjaName: rec.ninjaName,
      scrolls: [...rec.scrolls].sort((a, b) => a.priority - b.priority).map(s => ({ ...s })),
    })
    setErrors({})
    setScrollSearchKeyword('')
    setDialogOpen(true)
  }

  // 追加密卷到优先级末尾
  function addScrollEntry(scrollId: string) {
    const scroll = scrolls.find(s => s.id === scrollId)
    const entry: ScrollEntry = {
      scrollId,
      scrollName: scroll ? scroll.name : '',
      priority: form.scrolls.length + 1,
    }
    setForm({ ...form, scrolls: [...form.scrolls, entry] })
  }

  // 单击密卷图标：未加入则追加，已加入则移除
  function toggleScrollEntry(scrollId: string) {
    const index = form.scrolls.findIndex(s => s.scrollId === scrollId)
    if (index >= 0) {
      removeScrollEntry(index)
      return
    }
    addScrollEntry(scrollId)
  }

  function removeScrollEntry(index: number) {
    const newScrolls = form.scrolls.filter((_, i) => i !== index)
    newScrolls.forEach((s, i) => (s.priority = i + 1))
    setForm({ ...form, scrolls: newScrolls })
  }

  // 拖动重排：from 为起点下标，to 为目标下标
  function reorderScrolls(from: number | null, to: number) {
    if (from === null || from === to) return
    const next = [...form.scrolls]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    next.forEach((s, i) => (s.priority = i + 1))
    setForm({ ...form, scrolls: next })
    setDragIndex(null)
    setDragOverIndex(null)
  }

  function validate(): boolean {
    const e: typeof errors = {}
    if (!form.ninjaId) e.ninja = '请选择忍者'
    if (!editingId && form.ninjaId && recommendations.some(r => r.ninjaId === form.ninjaId)) {
      e.ninja = '该忍者已有推荐搭配，请修改现有记录或选择其他忍者'
    }
    if (form.scrolls.length === 0) e.scrolls = '请至少添加一个密卷'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function handleSubmit() {
    if (!validate()) return
    const data: IRecommendation = {
      id: editingId || Date.now().toString(),
      ninjaId: form.ninjaId,
      ninjaName: form.ninjaName,
      scrolls: form.scrolls.map((s, i) => ({ ...s, priority: i + 1 })),
    }
    if (editingId) {
      updateRecommendation(editingId, data)
    } else {
      addRecommendation(data)
    }
    setDialogOpen(false)
  }

  function handleDelete() {
    if (deleteId) {
      deleteRecommendation(deleteId)
      setDeleteId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          共 {recommendations.length} 条忍者推荐；点击忍者卡片添加或编辑搭配
        </p>
      </div>

      <Tabs value={currentTab} onValueChange={setCurrentTab}>
        <TabsList className="grid w-full max-w-xs grid-cols-2">
          <TabsTrigger value="grid" className="gap-1.5">
            <LayoutGrid className="size-4" />
            梯度视图
          </TabsTrigger>
          <TabsTrigger value="table" className="gap-1.5">
            <Table2 className="size-4" />
            表格模式
          </TabsTrigger>
        </TabsList>

        {/* ========== 梯度视图 ========== */}
        <TabsContent value="grid" className="mt-6">
          {/* ✨ 修改：搜索框与"取消梯度排行"开关同一行，开关在右上角 */}
          <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
            <div className="relative max-w-xs flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={gridSearchKeyword}
                onChange={(e) => setGridSearchKeyword(e.target.value)}
                placeholder="搜索忍者..."
                className="pl-9 pr-9"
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

            <div className="flex items-center gap-2">
              <Label htmlFor="rec-flat-toggle" className="text-sm cursor-pointer select-none">
                取消梯度排行
              </Label>
              <Switch
                id="rec-flat-toggle"
                checked={flatMode}
                onCheckedChange={setFlatMode}
              />
            </div>
          </div>

          <div className="space-y-10">
            {groupedNinjasForGrid.map(group => (
              <div key={group.tier ?? '__flat__'}>
                {/* ✨ 修改：平铺模式（取消梯度排行）不显示梯度标题 */}
                {group.tier && (
                  <div className="flex items-center gap-3 mb-4">
                    <Badge variant="outline" className={cn('text-sm font-bold px-3 py-1', TIER_COLORS[group.tier])}>
                      {group.tier}
                    </Badge>
                    <span className="text-sm text-muted-foreground">{group.ninjas.length} 位忍者</span>
                  </div>
                )}
                <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 md:gap-4">
                  {group.ninjas.map(ninja => {
                    const rec = recByNinjaId.get(ninja.id)
                    const hasRec = !!rec
                    return (
                      <div key={ninja.id} className="relative group">
                        <Card
                          className={cn(
                            'overflow-hidden transition-colors aspect-square flex items-center justify-center p-1 relative cursor-pointer',
                            hasRec
                              ? 'border-green-500/40 bg-card/60 hover:bg-card/80'
                              : 'border-border/40 bg-card/50 hover:bg-card/80'
                          )}
                          onClick={() => {
                            if (rec) openEdit(rec)
                            else openAddForNinja(ninja.id, ninja.name)
                          }}
                        >
                          <Image
                            src={ninja.imageUrl}
                            alt={ninja.name}
                            className="w-full h-full object-contain"
                          />
                          {hasRec ? (
                            <span className="absolute top-1 right-1 bg-green-500 text-white text-[10px] rounded px-1 py-0.5 font-medium">
                              已配
                            </span>
                          ) : (
                            <span className="absolute top-1 right-1 bg-muted-foreground/60 text-white text-[10px] rounded px-1 py-0.5 font-medium">
                              未配
                            </span>
                          )}
                        </Card>
                        <p className="text-xs text-muted-foreground truncate text-center mt-1">{ninja.name}</p>
                        <div className="absolute top-1 left-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {hasRec && rec && (
                            <Button
                              size="icon"
                              variant="destructive"
                              className="h-6 w-6 rounded-full"
                              onClick={(e) => { e.stopPropagation(); setDeleteId(rec.id) }}
                              title="删除推荐"
                            >
                              <Trash2 className="size-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
            {groupedNinjasForGrid.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">未找到忍者</p>
            )}
          </div>
        </TabsContent>

        {/* ========== 表格模式 ========== */}
        <TabsContent value="table" className="mt-6">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-50 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索忍者名称..."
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
              <SelectTrigger className="w-32.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ninjaName">忍者名称</SelectItem>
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
                      <TableHead className="whitespace-nowrap">忍者名称</TableHead>
                      <TableHead className="whitespace-nowrap">推荐密卷（优先级从高到低）</TableHead>
                      <TableHead className="whitespace-nowrap text-right w-30">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAndSorted.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground py-12">
                          <Link2 className="size-8 mx-auto mb-2 opacity-30" />
                          暂无推荐数据
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAndSorted.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">
                            <span className="block truncate max-w-40">{r.ninjaName}</span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {r.scrolls
                                .sort((a, b) => a.priority - b.priority)
                                .map((s, idx) => (
                                  <Badge key={s.scrollId} variant="secondary" className="text-xs">
                                    {idx + 1}. {s.scrollName}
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
                                onClick={() => openEdit(r)}
                              >
                                <Pencil className="size-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => setDeleteId(r.id)}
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
      </Tabs>

      {/* 新增/编辑对话框 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingId ? '编辑推荐搭配' : '新增推荐搭配'}</DialogTitle>
            <DialogDescription>
              点击密卷增删，拖动上方卡片调整优先级
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-md border p-2">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted/30">
                {(() => {
                  const selected = ninjas.find(n => n.id === form.ninjaId)
                  return selected?.imageUrl
                    ? <Image src={selected.imageUrl} alt={form.ninjaName} className="h-full w-full object-cover" />
                    : <UserRound className="h-4 w-4 text-muted-foreground" />
                })()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{form.ninjaName || '未选择忍者'}</p>
                <p className="text-xs text-muted-foreground">
                  {editingId ? '编辑现有搭配' : '添加新搭配'}
                </p>
              </div>
              {errors.ninja && <p className="ml-auto text-xs text-destructive">{errors.ninja}</p>}
            </div>

            <div className="space-y-2">
              <Label>推荐密卷（从左到右优先级由高到低，可拖动调整）</Label>
              <div className="flex flex-wrap items-start gap-2 min-h-20 rounded-md border p-2">
                {form.scrolls.length === 0 ? (
                  <p className="self-center px-1 text-xs text-muted-foreground">
                    从下方选择密卷，选中的密卷按点击顺序排在左侧
                  </p>
                ) : (
                  form.scrolls.map((entry, idx) => {
                    const scroll = scrolls.find(s => s.id === entry.scrollId)
                    return (
                      <div
                        key={entry.scrollId}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'move'
                          setDragIndex(idx)
                          setDragOverIndex(null)
                        }}
                        onDragOver={(e) => {
                          e.preventDefault()
                          setDragOverIndex(idx)
                        }}
                        onDrop={(e) => {
                          e.preventDefault()
                          reorderScrolls(dragIndex, idx)
                        }}
                        onDragEnd={() => {
                          setDragIndex(null)
                          setDragOverIndex(null)
                        }}
                        title="拖动调整优先级"
                        className={cn(
                          'relative flex w-16 cursor-grab flex-col items-center gap-1 rounded-md p-1 active:cursor-grabbing',
                          dragOverIndex === idx && dragIndex !== null && dragIndex !== idx
                            ? 'bg-primary/10 ring-2 ring-primary'
                            : 'hover:bg-muted/50'
                        )}
                      >
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border/40 bg-card">
                          {scroll?.imageUrl ? (
                            <img
                              src={scroll.imageUrl}
                              alt={entry.scrollName}
                              draggable={false}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center">
                              <ImageIcon className="size-4 text-muted-foreground" />
                            </div>
                          )}
                        </div>
                        <span className="absolute left-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-amber-200 text-[10px] font-bold text-amber-900 shadow">
                          {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeScrollEntry(idx)}
                          title="移除"
                          className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow"
                        >
                          <X className="size-3" />
                        </button>
                        <span className="w-full truncate text-center text-[11px] leading-tight">
                          {entry.scrollName}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
              {errors.scrolls && <p className="text-xs text-destructive">{errors.scrolls}</p>}
            </div>

            <div className="space-y-2">
              <Label>选择密卷</Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="搜索密卷..."
                  value={scrollSearchKeyword}
                  onChange={(e) => setScrollSearchKeyword(e.target.value)}
                  className="h-8 pl-8 text-sm"
                />
              </div>
              <div className="max-h-52 overflow-y-auto rounded-md border p-2">
                {filteredScrolls.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">无匹配密卷</p>
                ) : (
                  <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                    {filteredScrolls.map((scroll) => {
                      const position = form.scrolls.findIndex(s => s.scrollId === scroll.id)
                      return (
                        <button
                          type="button"
                          key={scroll.id}
                          onClick={() => toggleScrollEntry(scroll.id)}
                          title={position >= 0 ? '点击移出' : '点击加入'}
                          className={cn(
                            'flex flex-col items-center gap-1 rounded-lg p-1 transition-colors',
                            position >= 0 ? 'bg-primary/10 ring-1 ring-primary' : 'hover:bg-muted/50'
                          )}
                        >
                          <div className="relative h-11 w-11 shrink-0">
                            <div className="h-full w-full overflow-hidden rounded-full border border-border/40 bg-card">
                              {scroll.imageUrl ? (
                                <img
                                  src={scroll.imageUrl}
                                  alt={scroll.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <ImageIcon className="size-4 text-muted-foreground" />
                                </div>
                              )}
                            </div>
                            {position >= 0 && (
                              <span className="absolute left-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-amber-200 text-[10px] font-bold text-amber-900 shadow">
                                {position + 1}
                              </span>
                            )}
                          </div>
                          <span className="w-full truncate text-center text-[11px] leading-tight">
                            {scroll.name}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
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

      <AlertDialog open={!!deleteId} onOpenChange={(v) => !v && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除？</AlertDialogTitle>
            <AlertDialogDescription>
              删除后将无法恢复，确定要删除该忍者的推荐搭配吗？
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
