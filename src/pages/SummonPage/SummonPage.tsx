import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ScrollText, Search, X, Eye, EyeOff } from 'lucide-react'
import { Card } from '@/components/ui/card'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ISummon } from '@/data/summons'
import { Image } from '@/components/ui/image'
import { useData } from '@/contexts/DataContext'

export default function SummonPage() {
  const { summons, ninjas, ensureSummons } = useData()
  const [loading, setLoading] = useState(true)

  const [searchKeyword, setSearchKeyword] = useState('')
  const [selectedSummon, setSelectedSummon] = useState<ISummon | null>(null)
  const [showExclusive, setShowExclusive] = useState(false)

  useEffect(() => {
    ensureSummons().finally(() => setLoading(false))
  }, [ensureSummons])

  const filtered = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase()
    const list = kw
      ? summons.filter(s =>
          s.name.toLowerCase().includes(kw) ||
          (s.skill || '').toLowerCase().includes(kw) ||
          (s.description || '').toLowerCase().includes(kw)
        )
      : summons
    return [...list].sort((a, b) =>
      (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER)
    )
  }, [summons, searchKeyword])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground text-lg">加载通灵兽数据中...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-1">通灵兽<span className="text-primary">大全</span></h1>
            <p className="text-muted-foreground text-sm">点击图片查看详细信息</p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="summon-exclusive-toggle" className="text-sm cursor-pointer select-none">
              {showExclusive ? <Eye className="h-4 w-4 inline mr-1" /> : <EyeOff className="h-4 w-4 inline mr-1" />}
              显示专属
            </Label>
            <Switch
              id="summon-exclusive-toggle"
              checked={showExclusive}
              onCheckedChange={setShowExclusive}
            />
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={searchKeyword} onChange={e => setSearchKeyword(e.target.value)} placeholder="搜索名称、技能或描述..." className="pl-9 pr-9" />
          {searchKeyword && (
            <Button size="icon" variant="ghost" className="!absolute right-1.5 top-1/2 h-7 w-7 -translate-y-1/2" onClick={() => setSearchKeyword('')}><X className="h-4 w-4" /></Button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <ScrollText className="size-12 mb-4 opacity-30" />
            <p className="text-lg">没有找到匹配的通灵兽</p>
          </div>
        ) : (
          <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-3 md:gap-4">
            {filtered.map((summon, i) => (
              <motion.div key={summon.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.03 }}
                whileHover={{ y: -4 }} className="cursor-pointer" onClick={() => setSelectedSummon(summon)}
              >
                <Card className="overflow-hidden border-border/40 bg-card/50 hover:bg-card/80 transition-colors aspect-square flex items-center justify-center rounded-full relative">
                  <Image src={summon.imageUrl} alt={summon.name} className="w-full h-full object-cover rounded-full hover:scale-105 transition-transform duration-300" />
                  {showExclusive && summon.isExclusive && (
                    <span className="absolute top-1 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-[10px] rounded px-1 py-0.5 font-medium whitespace-nowrap">专属</span>
                  )}
                </Card>
                <p className="text-xs text-muted-foreground truncate text-center mt-1">{summon.name}</p>
              </motion.div>
            ))}
          </div>
        )}

        <Dialog open={!!selectedSummon} onOpenChange={open => !open && setSelectedSummon(null)}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader><DialogTitle>{selectedSummon?.name}</DialogTitle></DialogHeader>
            {selectedSummon && (
              <div className="space-y-4">
                <div className="w-40 h-40 mx-auto rounded-full overflow-hidden bg-muted">
                  <Image src={selectedSummon.imageUrl} alt={selectedSummon.name} className="w-full h-full object-cover" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">技能：</p>
                  <p className="text-sm text-muted-foreground">{selectedSummon.skill}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">描述：</p>
                  <p className="text-sm text-muted-foreground">{selectedSummon.description}</p>
                </div>
                {selectedSummon.isExclusive && selectedSummon.exclusiveEffect && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">专属效果：</p>
                    <p className="text-sm text-muted-foreground">{selectedSummon.exclusiveEffect}</p>
                  </div>
                )}
                {selectedSummon.isExclusive && selectedSummon.exclusiveNinjaIds && selectedSummon.exclusiveNinjaIds.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-sm font-medium">专属对应忍者：</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {selectedSummon.exclusiveNinjaIds
                        .map(id => ninjas.find(n => n.id === id))
                        .filter((n): n is NonNullable<typeof n> => n != null)
                        .sort((a, b) => (a.gameOrder ?? Number.MAX_SAFE_INTEGER) - (b.gameOrder ?? Number.MAX_SAFE_INTEGER))
                        .map(ninja => (
                          <div key={ninja.id} className="flex flex-col items-center w-14">
                            <div className="w-10 h-10 rounded-md overflow-hidden border border-border/40 bg-card">
                              <Image src={ninja.imageUrl} alt={ninja.name} className="w-full h-full object-cover" />
                            </div>
                            <span className="text-xs text-muted-foreground truncate max-w-full mt-0.5 text-center leading-tight">{ninja.name}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}