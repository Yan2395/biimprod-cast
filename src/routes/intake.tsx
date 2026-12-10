import { t } from '@/features/localization/locale';
import { createFileRoute } from '@tanstack/react-router';
import { IntakeWizard } from '@/features/intake/intake-form';
import { SITE_NAME, siteHead } from '@/lib/site';
export const Route=createFileRoute('/intake')({head:()=>siteHead(`${t('Анкета актёра')} — ${SITE_NAME}`,t('Анкета актёра на қазақша, русском и английском: личные данные, опыт, навыки и согласие на кастинг.'),'/intake'),component:IntakeWizard});
