import { z } from 'zod'
export const collectionSchema = (names: string[]) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Введите название коллекции.')
      .max(45, 'Не больше 45 символов.')
      .refine(
        (value) => !names.some((n) => n.toLowerCase() === value.toLowerCase()),
        'Коллекция с таким названием уже есть.',
      ),
  })
