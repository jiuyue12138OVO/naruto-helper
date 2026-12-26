import { DATA_VERSION } from '@/version'
import HeroSection from './HeroSection'
import FeatureCardsSection from './FeatureCardsSection'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <HeroSection />
      <FeatureCardsSection />

      <footer className="mt-auto border-t border-border/40 bg-card/40">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 text-center space-y-1">
          <p className="text-xs text-muted-foreground">
            若未能获取最新数据，请清除浏览器缓存或无痕模式打开本站。数据按需加载，首次打开稍慢，再次访问更快。
          </p>
          <p className="text-[11px] text-muted-foreground/60">版本：{DATA_VERSION}</p>
        </div>
      </footer>
    </div>
  )
}
