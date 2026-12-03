import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { CoachPanelCard } from '@/components/coaches/coach-panel-card';
import tr from '@/i18n/tr.json';
import { useCoachProfile, useCoachStats } from '@/hooks/use-coaches';
import type { CoachProfileRow } from '@/types/domain';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/hooks/use-coaches', () => ({
  useCoachProfile: jest.fn(),
  useCoachStats: jest.fn(),
}));

const coach = {
  user_id: 'hoca',
  headline: 'Maç oyuncusuna taktik',
  price_min: 1500,
  price_max: 2000,
  is_listed: true,
  verification_status: 'verified',
  rating_avg: 4.5,
  rating_count: 2,
} as CoachProfileRow;

describe('Hoca paneli', () => {
  const setup = (data: CoachProfileRow | null, stats?: object) => {
    jest.mocked(useCoachProfile).mockReturnValue({
      data,
      isError: false,
    } as unknown as ReturnType<typeof useCoachProfile>);
    jest.mocked(useCoachStats).mockReturnValue({
      data: stats,
    } as unknown as ReturnType<typeof useCoachStats>);
  };

  beforeEach(() => jest.mocked(router.push).mockReset());

  it('profil yoksa oluşturmaya çağırır, sayı sormaz', async () => {
    setup(null);
    await render(<CoachPanelCard userId="hoca" />);
    expect(screen.getByText(tr.coachPanel.create)).toBeTruthy();
    expect(useCoachStats).toHaveBeenLastCalledWith('hoca', false);
  });

  it('son 30 günün görüntülenme ve sohbet sayısını gösterir', async () => {
    setup(coach, { views30d: 12, conversations30d: 3 });
    await render(<CoachPanelCard userId="hoca" />);
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText(tr.coachPanel.views)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: tr.coachPanel.preview }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/coach/[id]', params: { id: 'hoca' } });
  });

  it('sayılar gelmeden çizgi', async () => {
    setup(coach);
    await render(<CoachPanelCard userId="hoca" />);
    expect(screen.getAllByText('–')).toHaveLength(2);
  });
});
