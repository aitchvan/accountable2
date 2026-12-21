import { z } from 'zod'

export const nameRule = z.string().trim().min(1, 'Enter a name.').max(200, 'Use 200 characters or fewer.')
