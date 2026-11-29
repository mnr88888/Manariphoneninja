
'use client';

import { useRef, useState, useEffect } from 'react';
import SocialInbox from '../shared/SocialInbox';
import {
  Home, Search, Clapperboard, Heart, Send, MessageCircle,
  Bookmark, MoreHorizontal, Plus, X, User,
  ChevronRight, ExternalLink, Link as LinkIcon,
  Settings, Trash2, Copy, Reply, Check, Users, Volume2, VolumeX, Play, Pause
} from 'lucide-react';

import { useSystem } from '../../system/SystemContext';
import { useOS } from '../../OSContext';
import { countSocialUnread, SOCIAL_KEYS, SOCIAL_SEEDS, SocialThread } from '../../system/inboxDelivery';
import { STORE_CHANGE_EVENT } from '../../system/storage';
import {
  INSTAGRAM_ACTIVITY_KEY,
  InstagramActivityStore,
  ensureInstagramActivity,
  getInstagramLikesForPosts,
  getInstagramUnread,
  markInstagramLikesRead,
  readInstagramActivity,
} from '../../system/instagramActivity';
import { usePersistentState } from '../shared/utils';

const NINJA_URL = 'https://ninja.com.sa';
const NINJA_AVATAR = '/ninja.webp';
const INSTAGRAM_REELS = [
  {
    id: 'v1',
    video: '/instagram-reels/v1.mp4',
    poster: '/instagram-reels/v1-poster.jpg',
    description: 'رمضان أحلى مع نينجا 🌙💚 جهّز سفرتك واطلب كل احتياجاتك بسهولة.',
    likes: 1280,
    comments: 36,
    reposts: 94,
  },
  {
    id: 'v2',
    video: '/instagram-reels/v2.mp4',
    poster: '/instagram-reels/v2-poster.jpg',
    description: 'طلباتك توصلك خلال دقائق 🛵 اطلب الآن وخلك جاهز لجمعة رمضان.',
    likes: 946,
    comments: 24,
    reposts: 61,
  },
];

type Tab = 'home' | 'explore' | 'reels' | 'activity' | 'profile' | 'messages';

interface CommentReply {
  id: string;
  author: string;
  avatar: string;
  text: string;
}

interface Comment {
  id: string;
  author: string;
  avatar: string;
  text: string;
  liked: boolean;
  likes: number;
  replies: CommentReply[];
}

interface Post {
  id: string;
  author: string;
  avatar: string;
  image: string;
  title: string;
  caption: string;
  likes: number;
  liked: boolean;
  saved: boolean;
  comments: Comment[];
  timestamp: number;
}

const NAMES = [
  'نورة','سارة','ريم','جود','لينا','دانة','شهد','مريم','هيا','أمل',
  'رغد','غادة','ليان','تالا','جنى','فاطمة','نوف','عبير','لمى','مي',
  'العنود','دلال','بسمة','روان','ياسمين','هند','منيرة','أروى','لجين','رزان',
  'غلا','ربى','سلمى','شوق','أثير','مها','ديما','أفنان','نجلاء','سحر',
  'رؤى','بيان','وجد','أريج','إيمان','خلود','ضحى','أسماء','حصة','لطيفة',
  'مشاعل','تهاني','وفاء','ابتسام','جمانة','لانا','ريتاج','ليلى','سما','رؤى',
  'نادية','رنا','شهد','ملاك','جوري','غيداء','شذى','إسراء','سمية','مريم',
  'هتون','سدن','ترف','رغد','جنى','رؤى','ديمة','نسرين','عائشة','صفاء',
  'رغيدة','نجود','نوف','أحلام','سارة','رغد','مضاوي','هيا','أمل','ريم',
  'عبير','رزان','تالا','لما','جود','دانة','نورة','ليان','غلا','شهد'
];

const PREDICTIONS = [
  250,320,280,350,300,275,400,330,290,450,
  310,260,380,340,295,420,360,270,315,390,
  285,325,410,300,355,245,370,335,280,430,
  310,290,350,460,275,320,395,305,340,285,
  375,260,315,440,300,355,280,330,405,290,
  350,275,385,310,420,295,365,250,340,400,
  285,320,450,305,375,270,335,390,300,425,
  280,350,310,460,290,365,325,410,275,340,
  380,300,435,260,355,315,395,280,345,420,
  305,370,250,330,400,285,360,310,445,295
];

const createSampleComments = (): Comment[] =>
  Array.from({ length: 100 }, (_, i) => ({
    id: `sample-${i + 1}`,
    author: NAMES[i],
    avatar: `https://i.pravatar.cc/120?img=${i + 1}`,
    text: `أتوقع قيمة السلة ${PREDICTIONS[i]} ريال`,
    liked: false,
    likes: Math.floor(Math.random() * 9),
    replies: [],
  }));

const INITIAL_POSTS: Post[] = [
  {
    id: 'ninja-campaign',
    author: 'Ninja',
    avatar: NINJA_AVATAR,
    image: '/eid-basket.png',
    title: 'مسابقة رمضان',
    caption:
      'رمضان أحلى مع نينجا! 🌙💚 خمّن قيمة سلة رمضان الموجودة بالصورة وادخل السحب للفوز بقسيمة 300 ريال. كل اللي عليك: تابع حسابنا، اعمل لايك للمنشور، واكتب توقعك بالتعليقات. بالتوفيق للجميع!',
    likes: 348,
    liked: false,
    saved: false,
    comments: createSampleComments(),
    timestamp: Date.now() - 3600000,
  },
  {
    id: 'ninja1',
    author: 'Ninja',
    avatar: NINJA_AVATAR,
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1080',
    title: 'سفرة رمضان أسهل مع نينجا',
    caption: 'جهّز إفطارك وسحورك من نينجا خلال أجواء رمضان 🌙💚 اطلب احتياجاتك وتابع وقت التوصيل من التطبيق.',
    likes: 1280,
    liked: false,
    saved: false,
    comments: [],
    timestamp: Date.now() - 7200000,
  },
  {
    id: 'ninja2',
    author: 'Ninja',
    avatar: NINJA_AVATAR,
    image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=1080',
    title: 'اختيارات رمضان على ذوقك',
    caption: 'من التمر والقهوة إلى احتياجات السحور، اختر طلبك الرمضاني ويوصلك لحد بابك 💚🌙',
    likes: 946,
    liked: false,
    saved: false,
    comments: [],
    timestamp: Date.now() - 28800000,
  },
  {
    id: 'ninja3',
    author: 'Ninja',
    avatar: NINJA_AVATAR,
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1080',
    title: 'لمة رمضان تجمعنا',
    caption: 'وش ناقص سفرة الإفطار الليلة؟ شاركنا طلبك الرمضاني المفضل من نينجا 👀🌙',
    likes: 2104,
    liked: false,
    saved: false,
    comments: [],
    timestamp: Date.now() - 86400000,
  },
];

const STORIES = [
  { id: 's1', name: 'قصتك', avatar: NINJA_AVATAR, image: INITIAL_POSTS[0].image, caption: 'رمضان مع نينجا 🌙💚 طلبات الإفطار والسحور توصلك بسهولة.' },
  { id: 's2', name: 'نورة', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300', image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1080', caption: 'أجواء رمضان أحلى مع نينجا 🌙' },
  { id: 's3', name: 'سارة', avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300', image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=1080', caption: 'وقت الإفطار يجمعنا على الخير 💚' },
  { id: 's4', name: 'فاطمة', avatar: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=300', image: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=1080', caption: 'تجهيزات رمضانية توصل لبابك 🌙' },
  { id: 's5', name: 'أحمد', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1080', caption: 'سحورك جاهز مع نينجا 💚' },
];

function relativeTime(timestamp: number) {
  const minutes = Math.max(1, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  return `منذ ${Math.floor(hours / 24)} يوم`;
}

export default function InstagramApp() {
  const {
    isDark,
    ninjaCampaign,
    updateNinjaCampaign,
    ninjaProfile,
    updateNinjaProfile,
    pendingDeepLink,
    locked,
  } = useSystem();
  const { activeApp, screenMode } = useOS();

  const [tab, setTab] = useState<Tab>('home');
  const [reelMuted, setReelMuted] = useState(true);
  const [activeReelId, setActiveReelId] = useState('v1');
  const [pausedReels, setPausedReels] = useState<Record<string, boolean>>({});
  const reelsContainerRef = useRef<HTMLDivElement>(null);
  const reelItemRefs = useRef<Record<string, HTMLElement | null>>({});
  const reelVideoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const [likedReels, setLikedReels] = useState<Record<string, boolean>>({});
  const [reelLikes, setReelLikes] = useState<Record<string, number>>(() =>
    Object.fromEntries(INSTAGRAM_REELS.map((reel) => [reel.id, reel.likes]))
  );
  const [reelReposts, setReelReposts] = useState<Record<string, number>>(() =>
    Object.fromEntries(INSTAGRAM_REELS.map((reel) => [reel.id, reel.reposts]))
  );
  const [reelCommentCounts, setReelCommentCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(INSTAGRAM_REELS.map((reel) => [reel.id, reel.comments]))
  );
  const [openReelComments, setOpenReelComments] = useState<string | null>(null);
  const [reelCommentDraft, setReelCommentDraft] = useState('');
  useEffect(() => {
    if (pendingDeepLink?.appId === 'instagram') { setModal(null); setTab('messages'); }
  }, [pendingDeepLink]);

  // مفتاح جديد لتهيئة التعليقات الجديدة
  const [posts, setPosts] = usePersistentState<Post[]>(
    'ig-ninja-posts-v4',
    INITIAL_POSTS
  );
  const [threads] = usePersistentState<SocialThread[]>(
    SOCIAL_KEYS.instagram,
    SOCIAL_SEEDS.instagram
  );
  const unreadMessages = countSocialUnread(threads);
  const [postsHydrated, setPostsHydrated] = useState(false);
  const [activityStore, setActivityStore] = useState<InstagramActivityStore>({
    version: 1,
    items: [],
    initializedPosts: [],
  });

  useEffect(() => {
    const reload = (event?: Event) => {
      const key = event instanceof StorageEvent
        ? event.key
        : (event as CustomEvent<{ key: string }> | undefined)?.detail?.key;
      if (event && key !== INSTAGRAM_ACTIVITY_KEY && key !== null) return;
      setActivityStore(readInstagramActivity());
    };
    reload();
    // The posts hook hydrates first; do not seed activity from INITIAL_POSTS.
    setPostsHydrated(true);
    window.addEventListener(STORE_CHANGE_EVENT, reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener(STORE_CHANGE_EVENT, reload);
      window.removeEventListener('storage', reload);
    };
  }, []);

  useEffect(() => {
    if (postsHydrated) ensureInstagramActivity(posts);
  }, [posts, postsHydrated]);

  const [modal, setModal] = useState<
    'story' | 'comments' | 'campaign' | 'profile' | 'post' | 'share' | null
  >(null);

  const [activeStory, setActiveStory] = useState(0);
  const [activePost, setActivePost] = useState<Post | null>(null);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [menuPost, setMenuPost] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
  const [shareTarget, setShareTarget] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [sharedTo, setSharedTo] = useState<string[]>([]);

  // This collection also backs the account profile: never source likes from DMs.
  const likes = getInstagramLikesForPosts(activityStore, posts);
  const unreadLikes = getInstagramUnread(activityStore, posts);

  useEffect(() => {
    if (tab !== 'activity' || modal || locked || activeApp !== 'instagram'
      || screenMode !== 'app' || pendingDeepLink?.appId === 'instagram') return;
    const visibleUnread = getInstagramLikesForPosts(activityStore, posts)
      .filter((item) => !item.read).map((item) => item.id);
    if (visibleUnread.length) markInstagramLikesRead(visibleUnread);
  }, [tab, modal, locked, activeApp, screenMode, pendingDeepLink, activityStore, posts]);

  const bg = isDark ? 'bg-black' : 'bg-white';
  const text = isDark ? 'text-white' : 'text-[#262626]';
  const muted = isDark ? 'text-white/50' : 'text-[#8e8e8e]';
  const border = isDark ? 'border-white/10' : 'border-[#efefef]';
  const soft = isDark ? 'bg-[#1c1c1e]' : 'bg-[#f5f5f5]';

  useEffect(() => {
    if (!postsHydrated) return;
    const copy: Record<string, [string, string]> = {
      'ninja-campaign': ['مسابقة رمضان', 'رمضان أحلى مع نينجا 🌙💚 خمّن قيمة سلة رمضان واطلب احتياجات إفطارك وسحورك من نينجا.'],
      ninja1: ['سفرة رمضان أسهل مع نينجا', 'جهّز إفطارك وسحورك من نينجا خلال أجواء رمضان 🌙💚'],
      ninja2: ['اختيارات رمضان على ذوقك', 'من التمر والقهوة إلى احتياجات السحور، اختر طلبك الرمضاني ويوصلك لحد بابك 💚🌙'],
      ninja3: ['لمة رمضان تجمعنا', 'وش ناقص سفرة الإفطار الليلة؟ شاركنا طلبك الرمضاني المفضل من نينجا 👀🌙'],
    };
    setPosts(prev => prev.map(post => copy[post.id] ? { ...post, title: copy[post.id][0], caption: copy[post.id][1] } : post));
  }, [postsHydrated, setPosts]);
  const displayPosts = posts.map(p => p.id === 'ninja-campaign' ? {
    ...p,
    author: ninjaProfile.name || 'Ninja',
    avatar: ninjaProfile.avatar || NINJA_AVATAR,
    image: ninjaCampaign.image || p.image,
    title: ninjaCampaign.title || p.title,
    caption: ninjaCampaign.description || p.caption,
  } : p);

  const updatePost = (id: string, changes: Partial<Post>) => {
    setPosts(prev => prev.map(p =>
      p.id === id ? { ...p, ...changes } : p
    ));
  };

  const toggleLike = (p: Post) => {
    updatePost(p.id, {
      liked: !p.liked,
      likes: Math.max(0, p.likes + (p.liked ? -1 : 1)),
    });
  };

  const toggleSave = (p: Post) => {
    updatePost(p.id, { saved: !p.saved });
  };

  const toggleCommentLike = (post: Post, comment: Comment) => {
    const comments = post.comments.map(c =>
      c.id === comment.id
        ? {
            ...c,
            liked: !c.liked,
            likes: Math.max(0, c.likes + (c.liked ? -1 : 1)),
          }
        : c
    );
    updatePost(post.id, { comments });
  };

  const addComment = () => {
    if (!draft.trim() || !activePost) return;

    const newComment: Comment = {
      id: Date.now().toString(),
      author: 'Ninja',
      avatar: ninjaProfile.avatar || NINJA_AVATAR,
      text: draft.trim(),
      liked: false,
      likes: 0,
      replies: [],
    };

    updatePost(activePost.id, {
      comments: [...activePost.comments, newComment],
    });

    setActivePost({
      ...activePost,
      comments: [...activePost.comments, newComment],
    });

    setDraft('');
  };

  const addReply = (post: Post, comment: Comment) => {
    if (!draft.trim()) return;

    const newReply: CommentReply = {
      id: Date.now().toString(),
      author: 'Ninja',
      avatar: ninjaProfile.avatar || NINJA_AVATAR,
      text: draft.trim(),
    };

    const comments = post.comments.map(c =>
      c.id === comment.id
        ? { ...c, replies: [...c.replies, newReply] }
        : c
    );

    updatePost(post.id, { comments });
    setActivePost({ ...post, comments });
    setDraft('');
    setReplyingTo(null);
  };

  const openComments = (p: Post) => {
    setActivePost(displayPosts.find(x => x.id === p.id) || p);
    setReplyingTo(null);
    setDraft('');
    setModal('comments');
  };

  const openShare = (target: string) => {
    setShareTarget(target);
    setShareCopied(false);
    setModal('share');
  };

  const renderUnreadBadge = (count: number) => count > 0 ? (
    <span className="absolute -right-2 -top-2 min-w-[17px] rounded-full bg-red-500 px-1 text-center text-[10px] font-semibold leading-[17px] text-white">
      {count > 99 ? '99+' : count}
    </span>
  ) : null;

  const renderMessagesButton = () => (
    <button
      onClick={() => setTab('messages')}
      aria-label={unreadMessages ? `الرسائل، ${unreadMessages} غير مقروءة` : 'الرسائل'}
      className="relative"
    >
      <Send className={text} />
      {renderUnreadBadge(unreadMessages)}
    </button>
  );

  const copyPostLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
    } catch {
      setShareCopied(false);
    }
  };

  const renderPost = (p: Post) => (
    <article key={p.id} className={`border-b ${border}`}>
      <div className="flex items-center gap-3 px-3 py-3">
        <img
          src={p.avatar}
          alt=""
          className="h-9 w-9 rounded-full object-cover"
        />
        <div className="min-w-0 flex-1">
          <b className={`block text-sm ${text}`}>{p.author}</b>
          <span className={`text-[11px] ${muted}`}>
            {relativeTime(p.timestamp)}
          </span>
        </div>
        <button
          onClick={() => setMenuPost(menuPost === p.id ? null : p.id)}
          aria-label="خيارات المنشور"
        >
          <MoreHorizontal className={text} />
        </button>
      </div>

      {/* الصورة كاملة بدون قص */}
      <button
        className="block w-full"
        onClick={() => {
          setActivePost(p);
          setModal('post');
        }}
      >
        <img
          src={p.image}
          alt={p.title}
          className="block h-auto w-full object-contain"
        />
      </button>

      <div className="px-3 py-3">
        <div className="flex items-center gap-4">
          <button onClick={() => toggleLike(p)} aria-label="إعجاب">
            <Heart
              size={25}
              className={p.liked ? 'fill-red-500 text-red-500' : text}
            />
          </button>

          <button onClick={() => openComments(p)} aria-label="التعليقات">
            <MessageCircle size={24} className={text} />
          </button>

          <button onClick={() => openShare('المنشور')} aria-label="إرسال">
            <Send size={23} className={text} />
          </button>

          <button
            className="mr-auto"
            onClick={() => toggleSave(p)}
            aria-label="حفظ"
          >
            <Bookmark
              size={24}
              className={p.saved ? 'fill-current' : text}
            />
          </button>
        </div>

        <b className={`mt-2 block text-sm ${text}`}>
          {p.likes.toLocaleString('en-US')} إعجاب
        </b>

        <p className={`mt-1 text-sm ${text}`}>
          <b>{p.author}</b> {p.caption}
        </p>

        <button
          onClick={() => openComments(p)}
          className={`mt-1 text-sm ${muted}`}
        >
          عرض جميع التعليقات ({p.comments.length})
        </button>

        <p className={`mt-1 text-[10px] ${muted}`}>
          {relativeTime(p.timestamp)}
        </p>
      </div>

      {menuPost === p.id && (
        <div
          className="fixed inset-0 z-[120] flex items-end bg-black/50"
          onClick={() => setMenuPost(null)}
        >
          <div
            className={`${bg} w-full rounded-t-3xl p-5`}
            onClick={e => e.stopPropagation()}
          >
            <button
              className={`flex w-full items-center gap-3 py-4 ${text}`}
              onClick={() => {
                setPosts(prev => prev.filter(x => x.id !== p.id));
                setMenuPost(null);
              }}
            >
              <Trash2 className="text-red-500" />
              حذف المنشور
            </button>
            <button
              className={`w-full py-3 ${text}`}
              onClick={() => setMenuPost(null)}
            >
              إلغاء
            </button>
          </div>
        </div>
      )}
    </article>
  );

  const renderHome = () => (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className={`flex items-center justify-between border-b px-4 py-3 ${border}`}>
        <b className={`text-2xl italic ${text}`}>Instagram</b>
        <div className="flex gap-5">
          <button
            onClick={() => setModal('campaign')}
            aria-label="إدارة الحملة"
          >
            <Plus className={text} />
          </button>
          <button
            onClick={() => setTab('activity')}
            aria-label={unreadLikes ? `الإعجابات، ${unreadLikes} جديدة` : 'الإعجابات'}
            className="relative"
          >
            <Heart className={text} />
            {renderUnreadBadge(unreadLikes)}
          </button>
          {renderMessagesButton()}
        </div>
      </div>

  
{/* Instagram Stories — External Stories Row */}
<div
  className={`relative z-20 flex w-full shrink-0 items-start gap-4 overflow-x-auto overflow-y-hidden border-b px-3 pt-3 pb-3 ${border}`}
  style={{
    minHeight: '108px',
    WebkitOverflowScrolling: 'touch',
    scrollbarWidth: 'none',
  }}
>
  {STORIES.map((s, i) => (
    <button
      key={s.id}
      type="button"
      onClick={() => {
        setActiveStory(i);
        setModal('story');
      }}
      className="flex w-[68px] min-w-[68px] shrink-0 flex-col items-center gap-1"
    >
      <div
        className={`flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-full p-[3px] ${
          i === 0
            ? 'bg-gray-300'
            : 'bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600'
        }`}
      >
        <img
          src={s.avatar}
          alt={s.name}
          className={`block h-[60px] w-[60px] rounded-full border-2 object-cover ${
            isDark ? 'border-black' : 'border-white'
          }`}
        />
      </div>

      <span
        className={`block w-full truncate text-center text-xs leading-4 ${text}`}
      >
        {s.name}
      </span>
    </button>
  ))}
</div>
      {displayPosts.map(renderPost)}
    </div>
  );

  const renderExplore = () => {
    const filtered = displayPosts.filter(p =>
      `${p.title} ${p.caption} ${p.author}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="p-3">
          <div className={`flex items-center gap-2 rounded-xl px-3 py-2 ${soft}`}>
            <Search size={18} className={muted} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="بحث"
              className={`w-full bg-transparent outline-none ${text}`}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-[2px]">
          {filtered.map(p => (
            <button
              key={p.id}
              onClick={() => {
                setActivePost(p);
                setModal('post');
              }}
            >
              <img
                src={p.image}
                alt=""
                className="aspect-square w-full object-cover"
              />
            </button>
          ))}
        </div>
      </div>
    );
  };

  useEffect(() => {
    if (tab !== 'reels' || !reelsContainerRef.current) return;
    const root = reelsContainerRef.current;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.6)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      const id = visible?.target.getAttribute('data-reel-id');
      if (id) setActiveReelId(id);
    }, { root, threshold: [0.6, 0.8, 1] });
    Object.values(reelItemRefs.current).forEach((item) => {
      if (item) observer.observe(item);
    });
    return () => observer.disconnect();
  }, [tab]);
  useEffect(() => {
    Object.entries(reelVideoRefs.current).forEach(([id, video]) => {
      if (!video) return;
      video.muted = reelMuted;
      const shouldPlay = tab === 'reels' && id === activeReelId && !pausedReels[id];
      if (shouldPlay) {
        void video.play().catch(() => undefined);
      } else {
        video.pause();
      }
    });
  }, [activeReelId, pausedReels, reelMuted, tab]);
  const toggleReelPlayback = (reelId: string) => {
    setPausedReels((prev) => ({ ...prev, [reelId]: !(prev[reelId] ?? false) }));
  };
  const renderReels = () => (
    <div ref={reelsContainerRef} className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto bg-black">
      {INSTAGRAM_REELS.map((reel) => {
        const isLiked = Boolean(likedReels[reel.id]);
        const isReposted = Boolean(reelReposts[reel.id] !== reel.reposts);
        const isPlaying = activeReelId === reel.id && !pausedReels[reel.id];
        return (
          <article
            key={reel.id}
            ref={(item) => { reelItemRefs.current[reel.id] = item; }}
            data-reel-id={reel.id}
            className="relative flex h-full min-h-full snap-start items-end overflow-hidden"
          >
            <video
              ref={(video) => { reelVideoRefs.current[reel.id] = video; }}
              src={reel.video}
              poster={reel.poster}
              className="absolute inset-0 h-full w-full object-contain bg-black"
              autoPlay={isPlaying}
              muted={reelMuted}
              loop
              playsInline
              controls={false}
              preload={activeReelId === reel.id ? 'auto' : 'metadata'}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/10" />
            <button
              type="button"
              aria-label={isPlaying ? 'إيقاف الفيديو' : 'تشغيل الفيديو'}
              onClick={() => toggleReelPlayback(reel.id)}
              className="absolute left-1/2 top-1/2 z-20 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm"
            >
              {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
            </button>
            <button
              type="button"
              aria-label={reelMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              onClick={() => setReelMuted((muted) => !muted)}
              className="absolute left-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"
            >
              {reelMuted ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>
            <div className="absolute bottom-24 right-3 z-20 flex flex-col items-center gap-4 text-white">
              <button type="button" onClick={() => {
                setLikedReels((prev) => ({ ...prev, [reel.id]: !prev[reel.id] }));
                setReelLikes((prev) => ({ ...prev, [reel.id]: prev[reel.id] + (isLiked ? -1 : 1) }));
              }} className="flex flex-col items-center gap-1" aria-label="إعجاب">
                <Heart size={29} className={isLiked ? 'fill-red-500 text-red-500' : 'text-white'} />
                <span className="text-[11px] font-semibold">{reelLikes[reel.id].toLocaleString('ar-SA')}</span>
              </button>
              <button type="button" onClick={() => setOpenReelComments((open) => open === reel.id ? null : reel.id)} className="flex flex-col items-center gap-1" aria-label="التعليقات">
                <MessageCircle size={28} />
                <span className="text-[11px] font-semibold">{reelCommentCounts[reel.id].toLocaleString('ar-SA')}</span>
              </button>
              <button type="button" onClick={() => setReelReposts((prev) => ({ ...prev, [reel.id]: prev[reel.id] + (isReposted ? -1 : 1) }))} className="flex flex-col items-center gap-1" aria-label="إعادة النشر">
                <Send size={27} className={isReposted ? 'text-green-400' : 'text-white'} />
                <span className="text-[11px] font-semibold">{reelReposts[reel.id].toLocaleString('ar-SA')}</span>
              </button>
            </div>
            <div className="relative z-10 w-full p-5 pb-7 pl-16 text-white">
              <b className="block text-base">Ninja</b>
              <p className="mt-2 text-sm leading-6">{reel.description}</p>
            </div>
            {openReelComments === reel.id && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!reelCommentDraft.trim()) return;
                  setReelCommentCounts((prev) => ({ ...prev, [reel.id]: prev[reel.id] + 1 }));
                  setReelCommentDraft('');
                  setOpenReelComments(null);
                }}
                className="absolute bottom-3 left-3 right-3 z-30 flex items-center gap-2 rounded-full bg-white px-3 py-2"
              >
                <input
                  value={reelCommentDraft}
                  onChange={(event) => setReelCommentDraft(event.target.value)}
                  placeholder="اكتب تعليقك..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-black outline-none"
                  autoFocus
                />
                <button type="submit" className="text-sm font-semibold text-blue-600">نشر</button>
              </form>
            )}
          </article>
        );
      })}
    </div>
  );

  const renderActivity = () => (
    <section className={`flex min-h-0 flex-1 flex-col ${text}`} data-instagram-activity="likes">
      <header className={`flex shrink-0 items-center gap-3 border-b px-4 py-3 ${border}`}>
        <button aria-label="رجوع" onClick={() => setTab('home')}>
          <ChevronRight size={23} />
        </button>
        <h2 className="flex-1 text-base font-bold">الإعجابات</h2>
        {renderMessagesButton()}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        {likes.map((item) => {
          const post = displayPosts.find((p) => p.id === item.postId && p.timestamp === item.postTimestamp);
          if (!post) return null;
          return (
            <button
              key={item.id}
              data-like-post-id={post.id}
              onClick={() => {
                markInstagramLikesRead([item.id]);
                setActivePost(post);
                setModal('post');
              }}
              className={`flex w-full items-center gap-3 border-b px-4 py-4 text-right ${border} ${item.read ? '' : soft}`}
              aria-label={`إعجاب ${item.actor} بمنشورك ${post.title}، فتح المنشور`}
            >
              <span className="relative shrink-0">
                <img src={item.avatar} alt="" className="h-11 w-11 rounded-full object-cover" />
                <span className={`absolute -bottom-1 -left-1 rounded-full p-1 ${bg}`}>
                  <Heart size={12} className="fill-red-500 text-red-500" />
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] leading-relaxed">
                  <b>{item.actor}</b>
                  {item.otherLikes > 0
                    ? ` و${item.otherLikes.toLocaleString('ar-SA')} آخرين أعجبوا بمنشورك`
                    : ' أعجبت بمنشورك'}
                </span>
                <span className={`mt-1 block truncate text-xs ${muted}`}>{post.title || post.caption}</span>
                <span className={`mt-1 block text-[10px] ${muted}`}>{relativeTime(item.timestamp)}</span>
              </span>
              <img src={post.image} alt={post.title} className="h-12 w-12 shrink-0 rounded-md object-cover" />
            </button>
          );
        })}
        {likes.length === 0 && (
          <div className="px-8 py-16 text-center">
            <Heart size={44} className={`mx-auto ${muted}`} />
            <b className="mt-4 block">لا توجد إعجابات بعد</b>
            <p className={`mt-2 text-sm leading-relaxed ${muted}`}>
              ستظهر هنا إعجابات الآخرين على منشوراتك، والرسائل في قسم الرسائل المنفصل.
            </p>
          </div>
        )}
      </div>
    </section>
  );

  const renderProfile = () => (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <header className={`flex items-center justify-between border-b p-4 ${border}`}>
        <b className={text}>{ninjaProfile.name || 'ninja'}</b>
        <button onClick={() => setModal('profile')}>
          <Settings className={text} />
        </button>
      </header>

      <div className="flex items-center gap-6 p-5">
        <img
          src={ninjaProfile.avatar || NINJA_AVATAR}
          alt=""
          className="h-20 w-20 rounded-full object-cover"
        />
        <div className="flex-1 text-center">
          <b className={text}>{displayPosts.length}</b>
          <p className={`text-xs ${muted}`}>منشورات</p>
        </div>
        <div className="flex-1 text-center">
          <b className={text}>12.8K</b>
          <p className={`text-xs ${muted}`}>متابعون</p>
        </div>
        <div className="flex-1 text-center">
          <b className={text}>120</b>
          <p className={`text-xs ${muted}`}>يتابع</p>
        </div>
      </div>

      <div className="px-4">
        <b className={text}>{ninjaProfile.name || 'Ninja'}</b>
        <p className={`mt-1 text-sm ${text}`}>
          {ninjaProfile.bio || 'كل احتياجاتك توصلك مع نينجا 💚'}
        </p>
        <a
          href={NINJA_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex items-center gap-1 text-sm font-semibold text-blue-500"
        >
          <LinkIcon size={15} /> ninja.com.sa <ExternalLink size={13} />
        </a>
        <button
          onClick={() => setModal('profile')}
          className={`mt-3 w-full rounded-lg py-2 text-sm font-semibold ${soft} ${text}`}
        >
          تعديل الملف الشخصي
        </button>
      </div>

      <div className={`mt-5 grid grid-cols-3 border-t ${border}`}>
        {displayPosts.map(p => (
          <button
            key={p.id}
            onClick={() => {
              setActivePost(p);
              setModal('post');
            }}
          >
            <img
              src={p.image}
              alt=""
              className="aspect-square w-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );

  const renderMessages = () => <SocialInbox appId="instagram" onClose={() => setTab('home')} />;

  return (
    <div className={`absolute inset-0 flex flex-col overflow-hidden ${bg}`} dir="rtl">
      <div className="h-12 shrink-0" />

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {tab === 'home' && renderHome()}
        {tab === 'explore' && renderExplore()}
        {tab === 'reels' && renderReels()}
        {tab === 'activity' && renderActivity()}
        {tab === 'profile' && renderProfile()}
        {tab === 'messages' && renderMessages()}
      </main>

      {tab !== 'messages' && (
        <nav className={`flex shrink-0 items-center justify-around border-t py-2 ${border} ${bg}`}>
          {[
            { id: 'home' as Tab, icon: Home, label: 'الرئيسية' },
            { id: 'explore' as Tab, icon: Search, label: 'استكشاف' },
            { id: 'reels' as Tab, icon: Clapperboard, label: 'ريلز' },
            { id: 'activity' as Tab, icon: Heart, label: 'الإعجابات' },
            { id: 'profile' as Tab, icon: User, label: 'الملف الشخصي' },
          ].map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                aria-label={item.label}
                aria-current={tab === item.id ? 'page' : undefined}
                className={`relative ${text} ${tab === item.id ? '' : 'opacity-40'}`}
              >
                <Icon size={24} />
                {item.id === 'activity' && renderUnreadBadge(unreadLikes)}
              </button>
            );
          })}
        </nav>
      )}

      {/* صفحة المنشور */}
      {modal === 'post' && activePost && (
        <div className={`absolute inset-0 z-[90] flex flex-col ${bg}`} dir="rtl">
          <div className="h-12 shrink-0" />
          <header className={`flex h-14 shrink-0 items-center justify-between border-b px-4 ${border}`}>
            <button onClick={() => setModal(null)}>
              <ChevronRight className={text} />
            </button>
            <b className={text}>المنشور</b>
            <span />
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {renderPost(displayPosts.find(p => p.id === activePost.id) || activePost)}
          </div>
        </div>
      )}

      {/* الستوري: نفس عرض الشاشة الكامل */}
      {modal === 'story' && (
        <div className="absolute inset-0 z-[100] flex flex-col bg-black text-white">
          <img
            src={STORIES[activeStory].image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="relative z-10 flex items-center gap-3 p-4">
            <img
              src={STORIES[activeStory].avatar}
              alt=""
              className="h-9 w-9 rounded-full"
            />
            <b>{STORIES[activeStory].name}</b>
            <button
              className="mr-auto"
              onClick={() => setModal(null)}
            >
              <X />
            </button>
          </div>
          <div className="relative z-10 mt-auto px-5 pb-3 text-center text-base font-semibold drop-shadow-lg">{STORIES[activeStory].caption}</div>
          <div className="relative z-10 flex h-1/2">
            <button
              className="w-1/3"
              onClick={() => setActiveStory(i => Math.max(0, i - 1))}
            />
            <div className="flex-1" />
            <button
              className="w-1/3"
              onClick={() =>
                activeStory < STORIES.length - 1
                  ? setActiveStory(i => i + 1)
                  : setModal(null)
              }
            />
          </div>
        </div>
      )}

      {/* نظام التعليقات المطور */}
      {modal === 'comments' && activePost && (
        <div
          className="absolute inset-0 z-[110] flex flex-col justify-end bg-black/50"
          onClick={() => setModal(null)}
        >
          <div
            className={`${bg} flex max-h-[85%] min-h-[55%] flex-col rounded-t-3xl`}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-center py-2">
              <div className={`h-1 w-10 rounded-full ${isDark ? 'bg-white/30' : 'bg-gray-300'}`} />
            </div>

            <div className={`flex items-center justify-between border-b px-4 pb-4 ${border}`}>
              <span className="w-6" />
              <div className="text-center">
                <b className={`block ${text}`}>التعليقات</b>
                <span className={`text-xs ${muted}`}>
                  {activePost.comments.length} تعليق
                </span>
              </div>
              <button onClick={() => setModal(null)}>
                <X className={text} />
              </button>
            </div>

            {/* منطقة التعليقات القابلة للتمرير */}
            <div className="min-h-0 flex-1 overflow-y-auto px-3">
              {activePost.comments.map(c => (
                <div key={c.id} className="py-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={c.avatar}
                      alt={c.author}
                      className="h-9 w-9 shrink-0 rounded-full bg-gray-200 object-cover"
                      onError={e => {
                        e.currentTarget.src = 'https://i.pravatar.cc/120?img=5';
                      }}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <b className={`text-[13px] ${text}`}>
                          {c.author}
                        </b>
                        <span className={`text-[13px] ${text}`}>
                          {c.text}
                        </span>
                      </div>

                      <div className={`mt-2 flex items-center gap-4 text-[11px] ${muted}`}>
                        <span>منذ ساعتين</span>
                        {c.likes > 0 && (
                          <b>{c.likes} إعجاب</b>
                        )}
                        <button
                          className="font-semibold"
                          onClick={() => {
                            setReplyingTo(c);
                            setDraft(`@${c.author} `);
                          }}
                        >
                          رد
                        </button>
                        <button
                          className="font-semibold"
                          onClick={() => openShare(`تعليق ${c.author}: ${c.text}`)}
                        >
                          إرسال
                        </button>
                      </div>

                      {c.replies.map(r => (
                        <div key={r.id} className="mt-3 flex items-start gap-2">
                          <img
                            src={r.avatar}
                            alt=""
                            className="h-7 w-7 shrink-0 rounded-full object-cover"
                          />
                          <div className="min-w-0">
                            <div className={`text-xs ${text}`}>
                              <b>{r.author}</b> {r.text}
                            </div>
                            <span className={`text-[10px] ${muted}`}>
                              منذ لحظات
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      className="flex shrink-0 flex-col items-center gap-1 pt-1"
                      onClick={() => toggleCommentLike(activePost, c)}
                      aria-label="إعجاب بالتعليق"
                    >
                      <Heart
                        size={15}
                        className={
                          c.liked
                            ? 'fill-red-500 text-red-500'
                            : muted
                        }
                      />
                      {c.likes > 0 && (
                        <span className={`text-[10px] ${muted}`}>
                          {c.likes}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              ))}

              {activePost.comments.length === 0 && (
                <div className="py-12 text-center">
                  <MessageCircle size={35} className={`mx-auto ${muted}`} />
                  <b className={`mt-3 block ${text}`}>
                    لا توجد تعليقات بعد
                  </b>
                  <p className={`mt-1 text-sm ${muted}`}>
                    كوني أول من يعلّق
                  </p>
                </div>
              )}
            </div>

            {/* صندوق إضافة تعليق أو رد */}
            <div className={`shrink-0 border-t p-3 ${border}`}>
              {replyingTo && (
                <div className={`mb-2 flex items-center justify-between text-xs ${muted}`}>
                  <span>الرد على {replyingTo.author}</span>
                  <button onClick={() => {
                    setReplyingTo(null);
                    setDraft('');
                  }}>
                    <X size={15} />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3">
                <img
                  src={ninjaProfile.avatar || NINJA_AVATAR}
                  alt=""
                  className="h-9 w-9 rounded-full object-cover"
                />

                <div className={`flex min-w-0 flex-1 items-center rounded-full border px-3 py-2 ${border}`}>
                  <input
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        replyingTo
                          ? addReply(activePost, replyingTo)
                          : addComment();
                      }
                    }}
                    placeholder={replyingTo ? 'اكتبي ردك...' : 'أضيفي تعليقاً...'}
                    className={`min-w-0 flex-1 bg-transparent text-sm outline-none ${text}`}
                  />

                  <button
                    disabled={!draft.trim()}
                    onClick={() =>
                      replyingTo
                        ? addReply(activePost, replyingTo)
                        : addComment()
                    }
                    className="mr-2 text-sm font-semibold text-blue-500 disabled:opacity-40"
                  >
                    نشر
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* نافذة الإرسال والمشاركة */}
      {modal === 'share' && (
        <div
          className="absolute inset-0 z-[130] flex items-end bg-black/50"
          onClick={() => setModal(null)}
        >
          <div
            className={`${bg} w-full rounded-t-3xl p-5`}
            onClick={e => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <b className={text}>مشاركة</b>
              <button onClick={() => setModal(null)}>
                <X className={text} />
              </button>
            </div>

            <p className={`mb-4 text-sm ${muted}`}>
              مشاركة {shareTarget}
            </p>

            <div className="flex gap-5 overflow-x-auto pb-5">
              {['نورة', 'سارة', 'ريم', 'جود', 'دانة'].map((name, i) => (
                <button
                  key={name}
                  className="flex shrink-0 flex-col items-center gap-2"
                  onClick={() => {
                    setSharedTo(prev =>
                      prev.includes(name) ? prev : [...prev, name]
                    );
                  }}
                >
                  <div className="relative">
                    <img
                      src={`https://i.pravatar.cc/120?img=${i + 10}`}
                      alt=""
                      className="h-14 w-14 rounded-full object-cover"
                    />
                    {sharedTo.includes(name) && (
                      <span className="absolute -bottom-1 -right-1 rounded-full bg-blue-500 p-1 text-white">
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <span className={`text-xs ${text}`}>{name}</span>
                </button>
              ))}
            </div>

            <button
              onClick={copyPostLink}
              className={`flex w-full items-center justify-center gap-2 rounded-xl border py-3 ${border} ${text}`}
            >
              {shareCopied ? <Check size={18} /> : <Copy size={18} />}
              {shareCopied ? 'تم نسخ الرابط' : 'نسخ رابط المنشور'}
            </button>

            {sharedTo.length > 0 && (
              <button
                onClick={() => setModal(null)}
                className="mt-3 w-full rounded-xl bg-blue-500 py-3 font-semibold text-white"
              >
                إرسال إلى {sharedTo.length} أشخاص
              </button>
            )}
          </div>
        </div>
      )}

      {/* إدارة الحملة */}
      {modal === 'campaign' && (
        <CampaignPanel
          bg={bg}
          text={text}
          border={border}
          soft={soft}
          initialImage={ninjaCampaign.image || ''}
          initialTitle={ninjaCampaign.title || ''}
          initialDescription={ninjaCampaign.description || ''}
          onClose={() => setModal(null)}
          onSave={(image: string, title: string, description: string, publish: boolean) => {
            updateNinjaCampaign({
              image,
              title,
              description,
              status: publish ? 'published' : 'draft',
              updatedAt: Date.now(),
            });

            if (publish) {
              setPosts(prev => [{
                id: 'ninja-campaign',
                author: ninjaProfile.name || 'Ninja',
                avatar: ninjaProfile.avatar || NINJA_AVATAR,
                image,
                title,
                caption: description,
                likes: 0,
                liked: false,
                saved: false,
                comments: createSampleComments(),
                timestamp: Date.now(),
              }, ...prev.filter(p => p.id !== 'ninja-campaign')]);
            }

            setModal(null);
          }}
        />
      )}

      {/* تعديل الحساب */}
      {modal === 'profile' && (
        <ProfilePanel
          bg={bg}
          text={text}
          border={border}
          initialName={ninjaProfile.name || 'Ninja'}
          initialBio={ninjaProfile.bio || 'كل احتياجاتك توصلك مع نينجا 💚'}
          initialAvatar={ninjaProfile.avatar || NINJA_AVATAR}
          onClose={() => setModal(null)}
          onSave={(name: string, bio: string, avatar: string) => {
            updateNinjaProfile({ name, bio, avatar });
            setModal(null);
          }}
        />
      )}
    </div>
  );
}

function CampaignPanel({
  bg, text, border, soft,
  initialImage, initialTitle, initialDescription,
  onClose, onSave
}: any) {
  const [image, setImage] = useState(initialImage);
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className={`absolute inset-0 z-[120] flex flex-col ${bg} p-4`} dir="rtl">
      <header className="flex items-center justify-between py-3">
        <button onClick={onClose}><X className={text} /></button>
        <b className={text}>إدارة منشور نينجا</b>
        <button
          onClick={() => onSave(image, title, description, true)}
          className="font-bold text-blue-500"
        >
          نشر
        </button>
      </header>

      {image && (
        <img
          src={image}
          alt=""
          className="h-52 w-full rounded-xl object-contain"
        />
      )}

      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => {
          const f = e.target.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => setImage(String(r.result || ''));
          r.readAsDataURL(f);
        }}
      />

      <button
        onClick={() => ref.current?.click()}
        className="mt-3 rounded-xl bg-blue-500 py-3 text-white"
      >
        اختيار صورة
      </button>

      <input
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="عنوان المنشور"
        className={`mt-4 rounded-xl border p-3 ${border} ${soft} ${text}`}
      />

      <textarea
        value={description}
        onChange={e => setDescription(e.target.value)}
        placeholder="وصف المنشور"
        rows={4}
        className={`mt-3 rounded-xl border p-3 ${border} ${soft} ${text}`}
      />

      <button
        onClick={() => onSave(image, title, description, false)}
        className={`mt-3 rounded-xl py-3 ${soft} ${text}`}
      >
        حفظ كمسودة
      </button>
    </div>
  );
}

function ProfilePanel({
  bg, text, border,
  initialName, initialBio, initialAvatar,
  onClose, onSave
}: any) {
  const [name, setName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [avatar, setAvatar] = useState(initialAvatar);
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className={`absolute inset-0 z-[120] flex flex-col ${bg} p-4`} dir="rtl">
      <header className="flex items-center justify-between py-3">
        <button onClick={onClose}><X className={text} /></button>
        <b className={text}>تعديل الملف الشخصي</b>
        <button
          onClick={() => onSave(name, bio, avatar)}
          className="font-bold text-blue-500"
        >
          حفظ
        </button>
      </header>

      <div className="flex flex-col items-center gap-3 p-4">
        <img
          src={avatar}
          alt=""
          className="h-24 w-24 rounded-full object-cover"
        />

        <input
          ref={ref}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => {
            const f = e.target.files?.[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = () => setAvatar(String(r.result || ''));
            r.readAsDataURL(f);
          }}
        />

        <button
          onClick={() => ref.current?.click()}
          className="text-sm font-semibold text-blue-500"
        >
          تغيير صورة الحساب
        </button>

        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="اسم الحساب"
          className={`w-full rounded-xl border p-3 ${border} ${bg} ${text}`}
        />

        <textarea
          value={bio}
          onChange={e => setBio(e.target.value)}
          rows={3}
          placeholder="النبذة التعريفية"
          className={`w-full rounded-xl border p-3 ${border} ${bg} ${text}`}
        />
      </div>
    </div>
  );
}
