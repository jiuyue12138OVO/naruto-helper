import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Swords, ScrollText, PawPrint, Trophy, Gamepad2, type LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

const FEATURES: { title: string; description: string; icon: LucideIcon; path: string }[] = [
  { title: '忍者', description: '强度排行 · 梯度筛选 · 定位查找', icon: Swords, path: '/tier-list' },
  { title: '密卷', description: '密卷图鉴 · 忍者密卷搭配推荐', icon: ScrollText, path: '/scrolls' },
  { title: '通灵兽', description: '通灵兽图鉴 · 技能效果速查', icon: PawPrint, path: '/summons' },
  { title: '武斗赛', description: 'BP模拟 · 克制关系 · 联机对战', icon: Trophy, path: '/battle-bp' },
  { title: '娱乐', description: '随机忍者 · 随机阵容 · 彩蛋图鉴', icon: Gamepad2, path: '/entertainment' },
]

export default function FeatureCardsSection() {
  const navigate = useNavigate()

  return (
    <section className="w-full py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-3">
            常用<span className="text-primary">功能</span>
          </h2>
          <p className="text-muted-foreground">五个模块，覆盖决斗场备战与娱乐</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-5">
          {FEATURES.map((feature, i) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.path}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
              >
                <Card
                  className="group cursor-pointer h-full rounded-xl border-border/70 bg-card/60 transition-colors duration-300 hover:border-primary/40 hover:bg-card"
                  onClick={() => navigate(feature.path)}
                >
                  <CardContent className="p-6 flex flex-col items-center text-center gap-4">
                    <div className="size-14 rounded-xl bg-primary/10 text-primary ring-1 ring-primary/20 flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                      <Icon className="size-7" strokeWidth={1.75} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-1.5 tracking-tight">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
