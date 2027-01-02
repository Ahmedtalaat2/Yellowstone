import type { Metadata } from 'next'
import { Shell } from '@/components/site/Shell'
import { asLang, lp } from '@/lib/i18n'

type LP = Promise<{ lang: string }>

const text = {
  ar: {
    title: 'سياسة الخصوصية',
    body: [
      ['ما الذي نجمعه', 'عند تصفحك للموقع نسجّل الصفحات التي تزورها والوقت الذي تقضيه فيها، مرتبطة برقم عشوائي في متصفحك وليس باسمك. لا نستخدم ملفات تعريف إعلانية. عند إنشاء حساب نحفظ بريدك الإلكتروني، والعقارات التي تحفظها، وعمليات البحث التي تطلب متابعتها، والاسم والهاتف إن أضفتهما.'],
      ['الرسائل الصوتية', 'عند إرسال رسالة صوتية في المحادثة يحوّلها مزوّد خدمة تقنية إلى نص للرد عليك. ولا نحتفظ بالتسجيل الصوتي نفسه على خوادمنا؛ يبقى في متصفحك فقط لتتمكن من سماعه، ويُحذف عند مسح المحادثة.'],
      ['محادثاتك مع المستشار الذكي', 'نحفظ المحادثة وملخصاً قصيراً لما تبحث عنه لنكمل معك من حيث توقفت ونقترح ما يناسبك. إن لم تسجّل الدخول تبقى محفوظة في متصفحك فقط، وإن سجّلت تُحفظ في حسابك. يعالج مزوّد خدمة تقنية نص المحادثة لكتابة الرد. يمكنك مسحها في أي وقت من زر المسح أعلى المحادثة.'],
      ['لماذا نجمعه', 'لنعرض لك ما يهمك، ولنبلغك عند تغيّر سعر عقار أعجبك أو طرح وحدات مشابهة، ولنتواصل معك عندما تطلب ذلك عبر النموذج أو واتساب أو حجز استشارة.'],
      ['الرسائل', 'لا نرسل إليك إلا ما وافقت عليه. يمكنك تغيير عدد مرات الرسائل أو إيقافها من صفحة «حسابي» أو من رابط الإلغاء في كل رسالة.'],
      ['حقوقك', 'يمكنك الاطلاع على بياناتك وتعديلها وحذف حسابك بالكامل في أي وقت من صفحة «حسابي»، وفق قانون حماية البيانات الشخصية في دولة الإمارات.'],
      ['المشاركة', 'لا نبيع بياناتك ولا نشاركها مع المطورين أو أي جهة أخرى. يتواصل معك فريق جسركس فقط.'],
    ],
  },
  en: {
    title: 'Privacy policy',
    body: [
      ['What we collect', 'While you browse we record the pages you visit and how long you stay, linked to a random number in your browser, not to your name. We use no advertising cookies. If you create an account we keep your e-mail, the properties you save, the searches you follow, and your name and phone if you add them.'],
      ['Voice messages', 'When you send a voice message in the chat, a technical provider turns it into text so we can answer. We do not keep the recording itself on our servers; it stays only in your browser so you can play it again, and is deleted when you clear the chat.'],
      ['Your chats with the smart advisor', 'We keep the chat and a short note of what you are looking for, so we can carry on where you stopped and suggest what fits. If you are not signed in they stay in your browser only; if you are, they are kept in your account. A technical provider processes the text to write the answer. You can erase them at any time with the erase button at the top of the chat.'],
      ['Why', 'To show you what matters to you, to tell you when a property you liked changes price or similar units come out, and to contact you when you ask through the form, WhatsApp or a booking.'],
      ['E-mails', 'We only send what you agreed to. Change how often, or stop them, from “My account” or the unsubscribe link in every e-mail.'],
      ['Your rights', 'You can see, change and fully delete your account at any time from “My account”, under the UAE personal data protection law.'],
      ['Sharing', 'We never sell your data or share it with developers or anyone else. Only the Jisrix team contacts you.'],
    ],
  },
}

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  return { title: text[lang].title, alternates: { canonical: lp(lang, '/privacy'), languages: { ar: '/privacy', en: '/en/privacy' } } }
}

export default async function PrivacyPage({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  const t = text[lang]
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{t.title}</h1></div></div>
      <div className="container prose" style={{ padding: '36px 0 90px', maxWidth: 820 }}>
        {t.body.map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}
      </div>
    </Shell>
  )
}
