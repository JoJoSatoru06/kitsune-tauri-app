import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { collectionSchema } from '../model/collection'
export function useCollection(names: string[], create: (name: string) => void) {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    defaultValues: { name: '' },
    resolver: zodResolver(collectionSchema(names)),
    mode: 'onChange',
  })
  return {
    name: register('name'),
    error: errors.name?.message,
    submit: handleSubmit(({ name }) => create(name)),
    isValid,
  }
}
