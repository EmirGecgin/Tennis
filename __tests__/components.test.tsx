import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button, ScoreDisplay, TrustBadge } from '@/components/ui';

describe('Button', () => {
  it('basınca onPress çağrılır', async () => {
    const onPress = jest.fn();
    await render(<Button label="Teklif gönder" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Teklif gönder' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('yüklenirken basılamaz', async () => {
    const onPress = jest.fn();
    await render(<Button label="Teklif gönder" loading onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Teklif gönder' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('imza bileşenleri', () => {
  it('güven puanı rozeti etiketi ve puanı okur', async () => {
    await render(<TrustBadge score={96} />);
    expect(screen.getByLabelText('Güven puanı 96, Güvenilir')).toBeTruthy();
  });

  it('skor tabelası setleri ve kazananı tek cümlede okur', async () => {
    await render(
      <ScoreDisplay
        playerA="Elif Şahin"
        playerB="Selin Aydın"
        sets={[{ a: 7, b: 6, tiebreak: { a: 7, b: 4 } }]}
        winner="a"
      />,
    );
    expect(
      screen.getByLabelText(
        'Elif Şahin - Selin Aydın. 1. set 7-6, tiebreak 7-4. Kazanan: Elif Şahin',
      ),
    ).toBeTruthy();
  });
});
