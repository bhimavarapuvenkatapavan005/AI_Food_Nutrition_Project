import { useState } from 'react'

export function useUsername() {
  const [username, setUsernameState] = useState(
    () => localStorage.getItem('food_app_username') || ''
  )

  const setUsername = (name) => {
    localStorage.setItem('food_app_username', name)
    setUsernameState(name)
  }

  return [username, setUsername]
}
