import { useContext, useMemo, useState } from 'react'
import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { ScaleLoader } from 'react-spinners'
import { authContext } from './context/AuthContext'
import type { Post } from './Interfaces/Posts'
import type { user } from './user'
import Singlepost from './Singlepost'

type ProfileUser = user & {
  followers?: number | unknown[]
  following?: number | unknown[]
  followersCount?: number
  followingCount?: number
}

type PostsResponse = {
  data?: {
    data?: {
      posts?: Post[]
    }
  }
}

function countValue(value: number | unknown[] | undefined, fallback?: number) {
  if (typeof fallback === 'number') return fallback
  if (typeof value === 'number') return value
  return Array.isArray(value) ? value.length : 0
}

export default function Profile() {
  const { userdata } = useContext(authContext) as { userdata: ProfileUser | null }
  const [activeTab, setActiveTab] = useState<'posts' | 'saved'>('posts')

  const { data, isLoading, isError, error, refetch } = useQuery<PostsResponse>({
    queryKey: ['profilePosts', userdata?._id],
    queryFn: () => axios.get('https://route-posts.routemisr.com/posts?limit=100&page=1', {
      headers: { Authorization: `Bearer ${localStorage.getItem('userToken')}` },
    }),
    enabled: Boolean(userdata?._id),
  })

  const posts = data?.data?.data?.posts ?? []
  const myPosts = useMemo(
    () => posts.filter((post) => post.user?._id === userdata?._id),
    [posts, userdata?._id],
  )
  const savedPosts = useMemo(
    () => posts.filter((post) => post.bookmarked === true),
    [posts],
  )
  const visiblePosts = activeTab === 'posts' ? myPosts : savedPosts
  const followers = countValue(userdata?.followers, userdata?.followersCount)
  const following = countValue(userdata?.following, userdata?.followingCount)

  if (!userdata) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-slate-50">
        <ScaleLoader color="#1877f2" />
      </main>
    )
  }

  return (
    <>
      <title>{userdata.name} | Profile</title>
      <main className="min-h-screen bg-[#f3f6fb] px-4 py-8 text-slate-800 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div
              className="relative h-48 bg-gradient-to-r from-blue-200 via-sky-100 to-indigo-200 sm:h-64"
              style={userdata.cover ? { backgroundImage: `url(${userdata.cover})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
              aria-label="Profile cover"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/30 to-transparent" />
              <span className="absolute bottom-4 right-4 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">
                <i className="fa-solid fa-image mr-2 text-blue-600" aria-hidden="true" />
                Profile cover
              </span>
            </div>

            <div className="relative px-5 pb-5 sm:px-8">
              <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-blue-100 text-3xl font-bold text-blue-700 shadow-md sm:h-32 sm:w-32">
                    {userdata.photo ? (
                      <img src={userdata.photo} alt={`${userdata.name}'s profile`} className="h-full w-full object-cover" />
                    ) : (
                      userdata.name?.charAt(0)?.toUpperCase()
                    )}
                  </div>
                  <div className="pb-1">
                    <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{userdata.name}</h1>
                    <p className="mt-1 text-sm font-medium text-slate-500">@{userdata.username}</p>
                    <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      <i className="fa-solid fa-circle-check" aria-hidden="true" /> Route Posts member
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-slate-200 rounded-2xl border border-slate-200 bg-slate-50 px-2 py-3 sm:min-w-[300px]">
                  <div className="px-3 text-center">
                    <p className="text-xl font-extrabold text-slate-900">{followers}</p>
                    <p className="mt-1 text-[10px] font-bold tracking-wider text-slate-500 sm:text-xs">FOLLOWERS</p>
                  </div>
                  <div className="px-3 text-center">
                    <p className="text-xl font-extrabold text-slate-900">{following}</p>
                    <p className="mt-1 text-[10px] font-bold tracking-wider text-slate-500 sm:text-xs">FOLLOWING</p>
                  </div>
                  <div className="px-3 text-center">
                    <p className="text-xl font-extrabold text-slate-900">{savedPosts.length}</p>
                    <p className="mt-1 text-[10px] font-bold tracking-wider text-slate-500 sm:text-xs">BOOKMARKS</p>
                  </div>
                </div>
              </div>

              <div className="mt-7 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-[1fr_auto] sm:items-center">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">About</h2>
                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                    <i className="fa-regular fa-envelope text-blue-600" aria-hidden="true" /> {userdata.email}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                    <i className="fa-solid fa-bolt text-amber-500" aria-hidden="true" /> Active on Route Posts
                  </p>
                </div>
                <div className="flex gap-3 text-center">
                  <div className="rounded-xl bg-slate-50 px-4 py-3">
                    <p className="text-lg font-extrabold text-slate-900">{myPosts.length}</p>
                    <p className="text-[10px] font-bold tracking-wide text-slate-500">MY POSTS</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-4 py-3">
                    <p className="text-lg font-extrabold text-slate-900">{savedPosts.length}</p>
                    <p className="text-[10px] font-bold tracking-wide text-slate-500">SAVED POSTS</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-slate-900">Your activity</h2>
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                <button
                  type="button"
                  onClick={() => setActiveTab('posts')}
                  className={`rounded-lg px-4 py-2 text-sm font-bold transition ${activeTab === 'posts' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-regular fa-file-lines mr-2" aria-hidden="true" /> My Posts
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('saved')}
                  className={`rounded-lg px-4 py-2 text-sm font-bold transition ${activeTab === 'saved' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <i className="fa-regular fa-bookmark mr-2" aria-hidden="true" /> Saved
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="flex justify-center rounded-2xl bg-white py-12 shadow-sm">
                <ScaleLoader color="#1877f2" />
              </div>
            ) : isError ? (
              <div className="rounded-2xl border border-red-100 bg-white p-6 text-center shadow-sm">
                <p className="font-semibold text-red-700">{axios.isAxiosError(error) ? error.response?.data?.message ?? error.message : 'Could not load your posts.'}</p>
                <button type="button" onClick={() => refetch()} className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700">Try again</button>
              </div>
            ) : visiblePosts.length ? (
              visiblePosts.map((post) => (
                <Singlepost key={post._id} postData={post} refetch={refetch} />
              ))
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-xl text-blue-600">
                  <i className={`fa-regular ${activeTab === 'posts' ? 'fa-file-lines' : 'fa-bookmark'}`} aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-bold text-slate-900">{activeTab === 'posts' ? 'No posts yet' : 'No saved posts yet'}</h3>
                <p className="mt-1 text-sm text-slate-500">{activeTab === 'posts' ? 'Your posts will appear here.' : 'Posts you save will appear here.'}</p>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  )
}
