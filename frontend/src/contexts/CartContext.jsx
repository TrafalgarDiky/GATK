import { createContext, useContext, useState } from 'react'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cart, setCart] = useState([])

  function addToCart(barang) {
    setCart(prev => {
      if (prev.some(c => c.barangId === barang.id)) return prev
      return [...prev, {
        barangId: barang.id,
        namaBarang: barang.namaBarang,
        kodeBarang: barang.kodeBarang,
        kategori: barang.kategori,
        satuan: barang.satuan,
        stok: barang.stok,
        gambarUrl: barang.gambarUrl ?? null,
        jumlahDiminta: 1,
      }]
    })
  }

  function removeFromCart(barangId) {
    setCart(prev => prev.filter(c => c.barangId !== barangId))
  }

  function changeQty(barangId, value) {
    setCart(prev => prev.map(c =>
      c.barangId === barangId
        ? { ...c, jumlahDiminta: Math.max(1, Math.min(c.stok, isNaN(value) ? 1 : value)) }
        : c
    ))
  }

  function clearCart() {
    setCart([])
  }

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, changeQty, clearCart }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
