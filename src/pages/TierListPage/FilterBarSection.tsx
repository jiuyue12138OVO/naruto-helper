import { useState } from 'react'
import { Search, X, SlidersHorizontal, ChevronDown, ChevronUp } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { useData } from '@/contexts/DataContext'

const TIERS = [
  { value: 'all', label: '全部' },
  { value: '天王', label: '天王' },
  { value: '伪天王', label: '伪天王' },
  { value: 't0顶', label: 't0顶' },
  { value: 't0上', label: 't0上' },
  { value: 't0中', label: 't0中' },
  { value: 't0下', label: 't0下' },
  { value: '准t0', label: '准t0' },
  { value: 't1', label: 't1' },
  { value: '准t1', label: '准t1' },
  { value: 't2', label: 't2' },
  { value: 't3', label: 't3' },
  { value: '...', label: '...' },
]

const RATINGS = ['all', 'S', 'A', 'B', 'C']

interface FilterBarSectionProps {
  activeTier: string
  onTierChange: (tier: string) => void
  activeRating: string
  onRatingChange: (rating: string) => void
  tagStatus: Record<string, 'include' | 'exclude'>
  onTagCycle: (tag: string) => void
  onClearTags: () => void
  acquisitionStatus: Record<string, 'include' | 'exclude'>
  onAcquisitionCycle: (option: string) => void
  onClearAcquisitions: () => void
  keyword: string
  onKeywordChange: (keyword: string) => void
  matchAllTags?: boolean
  onMatchAllTagsChange?: (matchAll: boolean) => void
}

export default function FilterBarSection({
  activeTier,
  onTierChange,
  activeRating,
  onRatingChange,
  tagStatus,
  onTagCycle,
  onClearTags,
  acquisitionStatus,
  onAcquisitionCycle,
  onClearAcquisitions,
  keyword,
  onKeywordChange,
  matchAllTags = false,
  onMatchAllTagsChange,
}: FilterBarSectionProps) {
  const { ninjaTags, acquisitionOptions } = useData()
  const includedTagsCount = Object.values(tagStatus).filter(v => v === 'include').length
  const [expanded, setExpanded] = useState(false)

  const activeFilterCount =
    (activeTier !== 'all' ? 1 : 0) +
    (activeRating !== 'all' ? 1 : 0) +
    Object.keys(tagStatus).length +
    Object.keys(acquisitionStatus).length +
    (keyword.trim() ? 1 : 0)

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}
        >
          <SlidersHorizontal className="size-4" />
          筛选条件
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[11px] font-medium leading-4 text-primary-foreground">
              {activeFilterCount}
            </span>
          )}
          {expanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </Button>
        {!expanded && activeFilterCount > 0 && (
          <span className="text-xs text-muted-foreground">已按条件筛选</span>
        )}
      </div>

      {expanded && (
        <div className="rounded-xl border border-border/60 bg-card/50 p-4 md:p-5 space-y-4">
      {/* 搜索 */}
      <div className="flex items-center gap-3">
        <span className="w-14 shrink-0 text-xs font-medium text-muted-foreground">搜索</span>
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder="搜索忍者名称..."
            className="pl-9 pr-9"
          />
          {keyword && (
            <Button
              size="icon"
              variant="ghost"
              className="!absolute right-1.5 top-1/2 z-20 h-7 w-7 -translate-y-1/2"
              onClick={() => onKeywordChange('')}
              aria-label="清除"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="h-px bg-border/60" />

      {/* 梯度 */}
      <div className="flex items-start gap-3">
        <span className="w-14 shrink-0 pt-2 text-xs font-medium text-muted-foreground">梯度</span>
        <div className="flex flex-1 flex-wrap gap-1.5">
          {TIERS.map((tier) => (
            <Button
              key={tier.value}
              variant={activeTier === tier.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => onTierChange(tier.value)}
              className={cn(
                'rounded-full px-3 text-xs font-medium transition-all',
                activeTier === tier.value
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'border-border/60 text-muted-foreground hover:text-foreground hover:border-border'
              )}
            >
              {tier.label}
            </Button>
          ))}
        </div>
      </div>

      {/* 评级 */}
      <div className="flex items-center gap-3">
        <span className="w-14 shrink-0 text-xs font-medium text-muted-foreground">评级</span>
        <Select value={activeRating} onValueChange={onRatingChange}>
          <SelectTrigger className="w-[100px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RATINGS.map(r => (
              <SelectItem key={r} value={r}>
                {r === 'all' ? '全部' : r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 定位 */}
      <div className="flex items-start gap-3">
        <span className="w-14 shrink-0 pt-1 text-xs font-medium text-muted-foreground">定位</span>
        <div className="flex flex-1 flex-wrap items-center gap-1.5">
          {ninjaTags.map(tag => {
            const status = tagStatus[tag]
            let variant: 'outline' | 'default' | 'destructive' = 'outline'
            if (status === 'include') variant = 'default'
            else if (status === 'exclude') variant = 'destructive'

            return (
              <Badge
                key={tag}
                variant={variant}
                className="cursor-pointer text-xs select-none"
                onClick={() => onTagCycle(tag)}
                title={
                  status === 'include'
                    ? '包含此标签（点击切换为排除）'
                    : status === 'exclude'
                    ? '排除此标签（点击取消）'
                    : '未筛选（点击包含）'
                }
              >
                {tag}
                {status === 'exclude' && (
                  <span className="ml-0.5 opacity-70">✕</span>
                )}
              </Badge>
            )
          })}
          {Object.keys(tagStatus).length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={onClearTags}
            >
              清除
            </Button>
          )}
          {includedTagsCount > 1 && onMatchAllTagsChange && (
            <div className="flex items-center gap-1.5 pl-1">
              <Switch
                id="match-all"
                checked={matchAllTags}
                onCheckedChange={onMatchAllTagsChange}
              />
              <Label htmlFor="match-all" className="text-xs text-muted-foreground cursor-pointer">
                同时包含所有标签
              </Label>
            </div>
          )}
        </div>
      </div>

      {/* 获取方式 */}
      {acquisitionOptions.length > 0 && (
        <div className="flex items-start gap-3">
          <span className="w-14 shrink-0 pt-1 text-xs font-medium text-muted-foreground">获取方式</span>
          <div className="flex flex-1 flex-wrap items-center gap-1.5">
            {acquisitionOptions.map(option => {
              const status = acquisitionStatus[option]
              let variant: 'outline' | 'default' | 'destructive' = 'outline'
              if (status === 'include') variant = 'default'
              else if (status === 'exclude') variant = 'destructive'

              return (
                <Badge
                  key={option}
                  variant={variant}
                  className="cursor-pointer text-xs select-none"
                  onClick={() => onAcquisitionCycle(option)}
                  title={
                    status === 'include'
                      ? '包含此获取方式（点击切换为排除）'
                      : status === 'exclude'
                      ? '排除此获取方式（点击取消）'
                      : '未筛选（点击包含）'
                  }
                >
                  {option}
                  {status === 'exclude' && (
                    <span className="ml-0.5 opacity-70">✕</span>
                  )}
                </Badge>
              )
            })}
            {Object.keys(acquisitionStatus).length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={onClearAcquisitions}
              >
                清除
              </Button>
            )}
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  )
}
