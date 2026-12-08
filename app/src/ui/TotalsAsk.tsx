/**
 * The trip totals question over the map (D-116, T-358): once per ended trip,
 * Share or Not now, and nothing else to do.
 *
 * Looked for when the map is on screen at an opening or a return to the front,
 * which is where the reveal notification lands the user.
 */

import { useCallback, useEffect, useState } from 'react';

import { deviceLanguage, t } from '../i18n';
import { formatDistance } from '../places/placeCard';
import { onReturnToFront } from '../navigation/onReturnToFront';
import {
  answerTotalsQuestion,
  pendingTotalsQuestion,
  retryPendingTotals,
  type TotalsQuestion,
} from '../souvenir/sendTotals';
import ChoiceDialog from './ChoiceDialog';

export default function TotalsAsk({ active }: { active: boolean }) {
  const [question, setQuestion] = useState<TotalsQuestion | null>(null);

  const look = useCallback(() => {
    void retryPendingTotals();
    void pendingTotalsQuestion().then(setQuestion);
  }, []);

  useEffect(() => {
    if (active) look();
  }, [active, look]);

  useEffect(() => onReturnToFront(look), [look]);

  if (!active || question === null) return null;

  const answer = (share: boolean) => {
    const asked = question;
    setQuestion(null);
    void answerTotalsQuestion(asked, share);
  };

  return (
    <ChoiceDialog
      icon="send"
      title={t('totals.title')}
      lead={t('totals.lead', {
        km: formatDistance(question.litM, deviceLanguage()),
        stamps: String(question.totals.stamps),
        days: String(question.totals.days),
      })}
      strong={t('totals.strong')}
      rest={t('totals.rest')}
      primary={{ label: t('totals.share'), onPress: () => answer(true) }}
      secondary={{ label: t('totals.notNow'), onPress: () => answer(false) }}
    />
  );
}
