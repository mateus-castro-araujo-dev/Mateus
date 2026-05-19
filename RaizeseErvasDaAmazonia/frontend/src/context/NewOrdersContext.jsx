import { createContext, useContext, useRef, useState, useCallback } from 'react'
import { useQuery } from 'react-query'
import { adminAPI } from '../services/api'

const NewOrdersContext = createContext({ count: 0, orders: [], clear: () => {} })

export function NewOrdersProvider({ children }) {
  const [newOrders, setNewOrders] = useState([])
  const knownMaxIdRef = useRef(null)
  const initializedRef = useRef(false)

  useQuery(
    ['admin-orders-poll'],
    () => adminAPI.orders({}).then(r => r.data),
    {
      refetchInterval: 15_000,
      refetchIntervalInBackground: true,
      onSuccess(data) {
        const list = data?.results ?? (Array.isArray(data) ? data : [])
        if (!list.length) return

        const maxId = Math.max(...list.map(o => o.id))

        if (!initializedRef.current) {
          knownMaxIdRef.current = maxId
          initializedRef.current = true
          return
        }

        if (maxId > (knownMaxIdRef.current ?? -1)) {
          const fresh = list.filter(o => o.id > (knownMaxIdRef.current ?? -1))
          knownMaxIdRef.current = maxId
          setNewOrders(prev => {
            const existingIds = new Set(prev.map(o => o.id))
            return [...prev, ...fresh.filter(o => !existingIds.has(o.id))]
          })
        }
      },
    }
  )

  const clear = useCallback(() => setNewOrders([]), [])

  return (
    <NewOrdersContext.Provider value={{ count: newOrders.length, orders: newOrders, clear }}>
      {children}
    </NewOrdersContext.Provider>
  )
}

export const useNewOrders = () => useContext(NewOrdersContext)
