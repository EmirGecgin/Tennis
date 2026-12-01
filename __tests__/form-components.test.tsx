import { fireEvent, render, screen } from '@testing-library/react-native';

import { AvailabilityGrid, CodeInput, OptionCard } from '@/components/ui';

describe('CodeInput', () => {
  it('rakam olmayanları atar ve uzunluğu sınırlar', async () => {
    const onChange = jest.fn();
    await render(
      <CodeInput accessibilityLabel="Giriş kodu" length={6} value="" onChange={onChange} />,
    );
    await fireEvent.changeText(screen.getByLabelText('Giriş kodu'), '12 34-56789');
    expect(onChange).toHaveBeenCalledWith('123456');
  });
});

describe('OptionCard', () => {
  it('başlık ve açıklamayı birlikte okur, seçim durumunu bildirir', async () => {
    const onPress = jest.fn();
    await render(
      <OptionCard title="Orta" description="Ralli tutuyorum." selected onPress={onPress} />,
    );
    const card = screen.getByRole('radio', { name: 'Orta. Ralli tutuyorum.' });
    expect(card.props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(card);
    expect(onPress).toHaveBeenCalled();
  });
});

describe('AvailabilityGrid', () => {
  it('hücreye basınca o dilimi ekler', async () => {
    const onChange = jest.fn();
    await render(<AvailabilityGrid value={{}} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Salı Akşam' }));
    expect(onChange).toHaveBeenCalledWith({ tue: ['evening'] });
  });

  it('salt okunurken seçim kutusu sunmaz', async () => {
    await render(<AvailabilityGrid value={{ mon: ['morning'] }} />);
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});
