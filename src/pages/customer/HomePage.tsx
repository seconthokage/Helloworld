import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { usePublicBranding } from '@/features/branding/hooks'
import { useT } from '@/hooks/useT'
import { cn } from '@/lib/utils'

export default function HomePage() {
  const { t } = useT()
  const { slogan } = usePublicBranding()
  return (
    <section className="flex flex-col items-start gap-6 py-16 sm:py-24">
      <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">{slogan}</h1>
      <p className="max-w-xl text-lg text-muted-foreground">{t('home.description')}</p>
      <Link to="/login" className={cn(buttonVariants({ size: 'lg' }), 'h-11 bg-cta px-6 text-base text-cta-foreground hover:bg-cta/90')}>
        {t('common.signIn')}
      </Link>
    </section>
  )
}
