import { ShopAvatar } from '@/components/ShopAvatar'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { TapToChat } from '@/features/events/components/TapToChat'
import type { PublicStorefront } from '@/lib/types'

interface ShopFaqProps {
  shop: PublicStorefront
  chatUrl: string
}

/** Common customer questions next to a direct contact card. */
export function ShopFaq({ shop, chatUrl }: ShopFaqProps) {
  const faqs = [
    {
      q: 'How do I place an order?',
      a: `Tap "Chat on WhatsApp" on any piece. Your message names the item, so ${shop.name} knows exactly what you want.`,
    },
    {
      q: 'Do I pay on this page?',
      a: `No. Urua only shows the collection. You agree on payment directly with ${shop.name} in your WhatsApp chat.`,
    },
    {
      q: 'Can I ask about sizes, colours or delivery?',
      a: 'Yes. Ask anything in the chat — the vendor can share more photos, confirm what is available and arrange delivery or pickup.',
    },
    {
      q: 'What if something is sold out?',
      a: 'Sold-out pieces stay on the page so you can still ask when they will be back in stock.',
    },
  ]

  return (
    <section aria-labelledby="faq-title" className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)] lg:gap-16">
        <div>
          <p className="eyebrow text-muted-foreground">Good to know</p>
          <h2 id="faq-title" className="display mt-2 text-[1.9rem] sm:text-[2.35rem]">
            Questions, answered
          </h2>
          <Accordion type="single" collapsible defaultValue="faq-0" className="mt-6">
            {faqs.map((faq, index) => (
              <AccordionItem key={faq.q} value={`faq-${index}`}>
                <AccordionTrigger className="py-4 text-base font-semibold">{faq.q}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <Card className="self-start bg-shop-soft py-6 ring-0">
          <CardHeader className="gap-4 px-6">
            <ShopAvatar name={shop.name} logoPath={shop.logoPath} accent={shop.accent} size="md" />
            <div className="flex flex-col gap-1.5">
              <CardTitle className="text-xl font-semibold tracking-[-0.03em]">Still unsure?</CardTitle>
              <CardDescription className="leading-relaxed text-foreground/70">
                Send {shop.name} a message. Real people reply, right inside WhatsApp.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="px-6">
            <ul className="flex flex-col gap-2 text-sm text-foreground/80">
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-shop" />
                No account or app download needed
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-shop" />
                Urua never sees your phone number
              </li>
            </ul>
          </CardContent>
          <CardFooter className="border-t-0 bg-transparent px-6 pt-2">
            <TapToChat
              href={chatUrl}
              slug={shop.slug}
              className="shop-cta inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"
            >
              <WhatsAppIcon size={18} />
              Message {shop.name}
            </TapToChat>
          </CardFooter>
        </Card>
      </div>
    </section>
  )
}
