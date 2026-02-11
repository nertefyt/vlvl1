import { useState, useEffect } from 'react'
import axios from 'axios'
import './App.css'

const tg = window.Telegram.WebApp;

function App() {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('catalog') // catalog или cart

  useEffect(() => {
    // Расширяем WebApp на весь экран
    tg.ready()
    tg.expand()

    // Загружаем товары
    loadProducts()

    // Настраиваем главную кнопку
    tg.MainButton.setText('🛒 Корзина (0)')
    tg.MainButton.onClick(handleMainButtonClick)
  }, [])

  useEffect(() => {
    // Обновляем текст главной кнопки
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0)
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)

    if (view === 'catalog') {
      tg.MainButton.setText(`🛒 Корзина (${itemCount}) - ${totalPrice.toFixed(2)}₽`)
      tg.MainButton.show()
    } else {
      tg.MainButton.setText(`Оформить заказ - ${totalPrice.toFixed(2)}₽`)
      if (cart.length > 0) {
        tg.MainButton.show()
      } else {
        tg.MainButton.hide()
      }
    }
  }, [cart, view])

  const loadProducts = async () => {
    try {
      // Замените на ваш API endpoint
      const response = await axios.get('/api/products')
      setProducts(response.data)
    } catch (error) {
      console.error('Ошибка загрузки товаров:', error)
      setProducts([
        {
          id: 1,
          name: 'condoms',
          price: 666,
          image: '/images/product1.jpg',
          description: 'qwertyuioplkjhgfdsazxcvbnm'
        },
        {
          id: 2,
          name: 'xros-xyecoc',
          price: 666,
          image: '/images/product2.jpg',
          description: '12345678909521234567890'
        },
        {
          id: 3,
          name: 'WAKA 200000',
          price: 666,
          image: '/images/product3.jpg',
          description: 'уариоычвсампригнекеуычвсампиро'
        }
      ])
      // Демо-данные для теста
//       setProducts([
//         {
//           id: 1,
//           name: 'Одноразовая POD-система VAPORESSO XROS NANO',
//           price: 999,
//           image: '/images/product1.jpg',
//           description: 'Компактная pod-система с отличной передачей вкуса'
//         },
//         {
//           id: 2,
//           name: 'Жидкость SMOKY 50мл',
//           price: 450,
//           image: '/images/product2.jpg',
//           description: 'Премиальная жидкость с насыщенным вкусом'
//         },
//         {
//           id: 3,
//           name: 'Испаритель VOOPOO PnP-VM1',
//           price: 250,
//           image: '/images/product3.jpg',
//           description: 'Сменный испаритель для устройств VOOPOO'
//         }
//       ])
    } finally {
      setLoading(false)
    }
  }

  const addToCart = (product) => {
    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === product.id)
      if (existing) {
        return prevCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prevCart, { ...product, quantity: 1 }]
    })

    // Haptic feedback
    tg.HapticFeedback.impactOccurred('medium')
  }

  const removeFromCart = (productId) => {
    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === productId)
      if (existing && existing.quantity > 1) {
        return prevCart.map(item =>
          item.id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
      }
      return prevCart.filter(item => item.id !== productId)
    })
  }

  const handleMainButtonClick = () => {
    if (view === 'catalog') {
      setView('cart')
      tg.BackButton.show()
      tg.BackButton.onClick(() => {
        setView('catalog')
        tg.BackButton.hide()
      })
    } else {
      // Оформление заказа
      sendOrder()
    }
  }

  const sendOrder = async () => {
    const orderData = {
      user_id: tg.initDataUnsafe?.user?.id,
      items: cart.map(item => ({
        product_id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
    }

    try {
      // Отправляем заказ
      await axios.post('/api/orders', orderData)

      // Или отправляем через Telegram
      tg.sendData(JSON.stringify(orderData))

      tg.showAlert('Заказ успешно оформлен! Мы свяжемся с вами в ближайшее время.', () => {
        tg.close()
      })
    } catch (error) {
      tg.showAlert('Ошибка при оформлении заказа. Попробуйте еще раз.')
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Загрузка каталога...</p>
      </div>
    )
  }

  return (
    <div className="app">
      {view === 'catalog' ? (
        <div className="catalog">
          <h1>🛍️ Каталог товаров</h1>
          <div className="products-grid">
            {products.map(product => (
              <div key={product.id} className="product-card">
                {product.image && (
                  <img src={product.image} alt={product.name} className="product-image" />
                )}
                <div className="product-info">
                  <h3>{product.name}</h3>
                  <p className="product-description">{product.description}</p>
                  <div className="product-footer">
                    <span className="product-price">{product.price}₽</span>
                    <button
                      className="btn-add"
                      onClick={() => addToCart(product)}
                    >
                      Добавить
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="cart">
          <h1>🛒 Корзина</h1>
          {cart.length === 0 ? (
            <div className="empty-cart">
              <p>Корзина пуста</p>
            </div>
          ) : (
            <div className="cart-items">
              {cart.map(item => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-info">
                    <h3>{item.name}</h3>
                    <p className="cart-item-price">{item.price}₽ × {item.quantity}</p>
                  </div>
                  <div className="cart-item-controls">
                    <button
                      className="btn-control"
                      onClick={() => removeFromCart(item.id)}
                    >
                      −
                    </button>
                    <span className="quantity">{item.quantity}</span>
                    <button
                      className="btn-control"
                      onClick={() => addToCart(item)}
                    >
                      +
                    </button>
                  </div>
                  <div className="cart-item-total">
                    {(item.price * item.quantity).toFixed(2)}₽
                  </div>
                </div>
              ))}
              <div className="cart-total">
                <h2>Итого: {cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}₽</h2>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default App