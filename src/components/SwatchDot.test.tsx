import { render, screen } from '@testing-library/react-native';

import { SwatchDot } from '@/components';

describe('SwatchDot', () => {
  it('names the colour for VoiceOver', async () => {
    await render(<SwatchDot hex="#C4124F" name="Cherry red" />);
    expect(screen.getByRole('image', { name: 'Cherry red' })).toHaveStyle({
      backgroundColor: '#C4124F',
    });
  });

  it('is a circle of the requested size', async () => {
    await render(<SwatchDot hex="#FFFFFF" name="Milky white" size={40} />);
    expect(screen.getByRole('image')).toHaveStyle({ width: 40, height: 40, borderRadius: 20 });
  });
});
