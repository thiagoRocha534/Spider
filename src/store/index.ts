/**
 * Ponto único de importação do estado global:
 *   import { store, authTokenAtom } from './store'
 *
 * Cada domínio de estado ganha seu próprio arquivo nesta pasta e é reexportado aqui.
 *
 * Formatos de atom disponíveis:
 *   atom(valorInicial)                    -> primitivo, use com useAtom
 *   atom((get) => ...)                    -> derivado só-leitura, use com useAtomValue
 *   atom(null, (get, set) => ...)         -> ação de escrita, use com useSetAtom
 *   atomWithStorage('chave', inicial, storage, { getOnInit: true })  -> persistido
 */
export { store } from './store'
export * from './auth'
export * from './filters'
export * from './signOutDialog'
