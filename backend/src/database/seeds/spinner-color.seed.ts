import { DataSource } from 'typeorm';
import { SpinnerColor } from '../entities';

export async function seedSpinnerColors(dataSource: DataSource) {
  const repository = dataSource.getRepository(SpinnerColor);
  await repository.upsert(
    [
      ['Red', 'red', '#FF3B30'],
      ['Orange', 'orange', '#FF9500'],
      ['Yellow', 'yellow', '#FFCC00'],
      ['Green', 'green', '#4CD964'],
      ['Light Blue', 'light-blue', '#5AC8FA'],
      ['Blue', 'blue', '#007AFF'],
      ['Indigo', 'indigo', '#5856D6'],
      ['Pink', 'pink', '#FF2D55'],
      ['Purple', 'purple', '#AF52DE'],
    ].map(([colorName, colorSlug, hexCode]) => ({
      colorName,
      colorSlug,
      hexCode,
    })),
    ['colorSlug'],
  );
  console.log('Spinner colors seeded.');
}
