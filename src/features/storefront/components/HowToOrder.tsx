import { HandCoins, MessageCircle, MousePointerClick } from 'lucide-react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const STEPS = [
  {
    icon: MousePointerClick,
    title: 'Pick a piece',
    description: 'Browse the collection and open anything you like to see every photo and the price.',
  },
  {
    icon: MessageCircle,
    title: 'Chat on WhatsApp',
    description: 'One tap starts a chat with the vendor, with the item already named in your message.',
  },
  {
    icon: HandCoins,
    title: 'Pay the vendor directly',
    description: 'Agree on payment and delivery or pickup together. Urua never takes your money.',
  },
] as const

/** Three-step explainer so first-time customers know what happens after they tap. */
export function HowToOrder({ shopName }: { shopName: string }) {
  return (
    <section aria-labelledby="how-title" className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col gap-2">
        <p className="eyebrow text-muted-foreground">How ordering works</p>
        <h2 id="how-title" className="display text-balance text-[1.9rem] sm:text-[2.35rem]">
          From this page to your door, through {shopName}.
        </h2>
      </div>

      <ol className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex">
            <Card className="w-full gap-0 py-5 shadow-card">
              <CardHeader className="gap-3 px-5">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-full bg-shop-soft text-shop">
                    <step.icon aria-hidden="true" size={20} />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                    Step {index + 1}
                  </span>
                </div>
                <CardTitle className="mt-2 text-base font-semibold tracking-[-0.02em]">{step.title}</CardTitle>
                <CardDescription className="leading-relaxed">{step.description}</CardDescription>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  )
}
