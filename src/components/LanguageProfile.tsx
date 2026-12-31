import { UserRound } from 'lucide-react'
import { languageOptions, profileTitle } from '../language'
import type { useLanguageSetting } from '../use-language'
import './welcome.css'
import { BackLink, Choices, ErrorText } from './controls'
import { ScreenHeading, SectionPanel } from './VisualSystem'

type LanguageSetting = ReturnType<typeof useLanguageSetting>

export function LanguageProfile({ language }: { language: LanguageSetting }) {
  const { form, saving, error, choose } = language
  if (!form) return (
    <div className="welcome">
      <div className="brand-wordmark">
        <span><b>FENCING</b> <em>MIND</em></span>
        <small><span>Trening</span> • <span>Wiedza</span> • <span>Rozwój</span></small>
      </div>
      <img className="welcome-athletes" src={import.meta.env.BASE_URL + 'illustrations/fencing-welcome.webp'}
        width="1000" height="1094" alt="" />
      <h1 id="page-title" tabIndex={-1}>Kim jesteś?</h1>
      <p>Wybierz formę, której mam używać w aplikacji.</p>
      <fieldset disabled={saving}>
        <Choices label="Kim jesteś?" name="language" value={form} options={languageOptions} onChange={choose} />
      </fieldset>
      {saving && <p role="status">Zapisywanie…</p>}
      <ErrorText>{error}</ErrorText>
    </div>
  )
  return (
    <div className="config-page">

        <BackLink />
        <ScreenHeading icon={<UserRound />} title={profileTitle[form]} description="Ustawienia na tym urządzeniu" />

      <SectionPanel id="language-title" title="Forma językowa">
        <p>Wybór dotyczy komunikatów i instrukcji treningowych.</p>
        <fieldset disabled={saving}>
          <Choices label="Wybierz jedną opcję" name="language" value={form} options={languageOptions} onChange={choose} />
        </fieldset>
        {saving && <p role="status">Zapisywanie…</p>}
        <ErrorText>{error}</ErrorText>
      </SectionPanel>
    </div>
  )
}
