import { useMemo, useState } from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ScaleLoader } from 'react-spinners'

type NotificationActor = {
  _id?: string
  name?: string
  username?: string
  photo?: string
  avatar?: string
}

type NotificationItem = {
  _id?: string
  id?: string
  type?: string
  action?: string
  message?: string
  text?: string
  content?: string
  read?: boolean
  isRead?: boolean
  is_read?: boolean
  status?: string
  createdAt?: string
  actor?: NotificationActor
  sender?: NotificationActor
  user?: NotificationActor
  from?: NotificationActor
  notificationCreator?: NotificationActor
  [key: string]: unknown
}

type NotificationResponse = {
  data?: {
    notifications?: NotificationItem[]
    items?: NotificationItem[]
    unreadCount?: number
    count?: number
  }
}

const apiBase = 'https://route-posts.routemisr.com'

function getHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('userToken')}` }
}

function getActor(notification: NotificationItem): NotificationActor {
  return notification.actor ?? notification.sender ?? notification.user ?? notification.from ?? notification.notificationCreator ?? {}
}

function isRead(notification: NotificationItem) {
  return Boolean(notification.isRead ?? notification.is_read ?? notification.read ?? notification.status === 'read')
}

function getNotificationText(notification: NotificationItem) {
  const text = notification.message ?? notification.text ?? notification.content
  if (typeof text === 'string' && text.trim()) return text

  const type = `${notification.type ?? notification.action ?? ''}`.toLowerCase()
  if (type.includes('like')) return 'liked your post'
  if (type.includes('comment')) return 'commented on your post'
  if (type.includes('share')) return 'shared your post'
  if (type.includes('follow')) return 'started following you'
  return 'interacted with you'
}

function timeAgo(date?: string) {
  if (!date) return 'Recently'
  const timestamp = new Date(date).getTime()
  if (Number.isNaN(timestamp)) return 'Recently'
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo`
  return `${Math.floor(months / 12)}y`
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? error.message
  }
  return 'Something went wrong. Please try again.'
}

export default function Notifications() {
  const [activeFilter, setActiveFilter] = useState<'all' | 'unread'>('all')
  const queryClient = useQueryClient()

  const { data: notifications = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const { data } = await axios.get<NotificationResponse>(`${apiBase}/notifications?page=1&limit=30`, { headers: getHeaders() })
      return data?.data?.notifications ?? data?.data?.items ?? []
    },
  })

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unreadNotifications'],
    queryFn: async () => {
      const { data } = await axios.get<NotificationResponse>(`${apiBase}/notifications/unread-count`, { headers: getHeaders() })
      return data?.data?.unreadCount ?? data?.data?.count ?? 0
    },
  })

  const markOneRead = useMutation({
    mutationFn: (id: string) => axios.patch(`${apiBase}/notifications/${id}/read`, {}, { headers: getHeaders() }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
        queryClient.invalidateQueries({ queryKey: ['unreadNotifications'] }),
      ])
    },
  })

  const markAllRead = useMutation({
    mutationFn: () => axios.patch(`${apiBase}/notifications/read-all`, {}, { headers: getHeaders() }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
        queryClient.invalidateQueries({ queryKey: ['unreadNotifications'] }),
      ])
    },
  })

  const visibleNotifications = useMemo(
    () => activeFilter === 'unread' ? notifications.filter((item) => !isRead(item)) : notifications,
    [activeFilter, notifications],
  )

  return (
    <>
      <title>Notifications</title>
      <main className="min-h-screen bg-[#f3f6fb] px-4 py-8 text-slate-800 sm:px-6">
        <section className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <header className="border-b border-slate-100 px-5 pb-5 pt-6 sm:px-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">Notifications</h1>
                <p className="mt-1 max-w-md text-sm leading-5 text-slate-500">
                  Realtime updates for likes, comments, shares, and follows.
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-lg text-blue-600">
                <i className="fa-regular fa-bell" aria-hidden="true" />
              </span>
            </div>

            <button
              type="button"
              onClick={() => markAllRead.mutate()}
              disabled={!unreadCount || markAllRead.isPending}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <i className="fa-solid fa-check-double text-xs" aria-hidden="true" />
              {markAllRead.isPending ? 'Marking as read…' : 'Mark all as read'}
            </button>

            <div className="mt-4 flex gap-2 rounded-full bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-bold transition ${activeFilter === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter('unread')}
                className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${activeFilter === 'unread' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}
              >
                Unread
                <span className={`rounded-full px-2 py-0.5 text-xs ${activeFilter === 'unread' ? 'bg-white/20 text-white' : 'bg-white text-slate-600'}`}>{unreadCount}</span>
              </button>
            </div>
          </header>

          {isLoading ? (
            <div className="flex justify-center py-16"><ScaleLoader color="#1877f2" /></div>
          ) : isError ? (
            <div className="px-6 py-12 text-center">
              <p className="font-semibold text-red-700">{getErrorMessage(error)}</p>
              <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">Try again</button>
            </div>
          ) : visibleNotifications.length ? (
            <div className="space-y-2 p-3 sm:p-4">
              {visibleNotifications.map((notification, index) => {
                const id = notification._id ?? notification.id ?? `${notification.createdAt ?? 'notification'}-${index}`
                const actor = getActor(notification)
                const name = actor.name ?? actor.username ?? 'Someone'
                const photo = actor.photo ?? actor.avatar
                const read = isRead(notification)
                const icon = `${notification.type ?? notification.action ?? ''}`.toLowerCase().includes('comment')
                  ? 'fa-comment'
                  : `${notification.type ?? notification.action ?? ''}`.toLowerCase().includes('share')
                    ? 'fa-share'
                    : `${notification.type ?? notification.action ?? ''}`.toLowerCase().includes('follow')
                      ? 'fa-user-plus'
                      : 'fa-heart'

                return (
                  <article key={id} className={`flex gap-3 rounded-2xl p-3 transition sm:gap-4 sm:p-4 ${read ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/80 hover:bg-blue-50'}`}>
                    <div className="relative shrink-0">
                      {photo ? (
                        <img src={photo} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-white" />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 font-bold text-slate-600">{name.charAt(0).toUpperCase()}</div>
                      )}
                      <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-white text-[10px] text-blue-600">
                        <i className={`fa-solid ${icon}`} aria-hidden="true" />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-6 text-slate-700">
                        <span className="font-extrabold text-slate-900">{name}</span>{' '}
                        <span>{getNotificationText(notification)}</span>
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <span>{timeAgo(notification.createdAt)}</span>
                        {!read && <span className="h-1.5 w-1.5 rounded-full bg-blue-600" aria-label="Unread" />}
                      </div>
                      {!read && (notification._id || notification.id) && (
                        <button
                          type="button"
                          onClick={() => markOneRead.mutate(notification._id ?? notification.id!)}
                          disabled={markOneRead.isPending}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-sm hover:bg-blue-50 disabled:opacity-50"
                        >
                          <i className="fa-solid fa-check text-[10px]" aria-hidden="true" /> Mark as read
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-400">
                <i className="fa-regular fa-bell-slash" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-bold text-slate-900">{activeFilter === 'unread' ? 'No unread notifications' : 'No notifications yet'}</h2>
              <p className="mt-1 text-sm text-slate-500">When someone likes, comments, or shares your posts, you’ll see it here.</p>
            </div>
          )}
        </section>
      </main>
    </>
  )
}
