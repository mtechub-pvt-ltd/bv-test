import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { client } from '../../configs/client';
import socketService from '../../services/socketService';
import { IoSend, IoCheckmark, IoCheckmarkDone, IoImageOutline, IoVideocamOutline, IoAdd, IoCloseCircle, IoMic, IoStopCircle, IoPlay, IoPause, IoSearch } from 'react-icons/io5';
import { FaArrowLeft } from 'react-icons/fa';
import { uploadImage, uploadVideo, uploadFile } from '../../utils/permanentMedia';
import { formatMondoPrice } from '../../utils/formatMondoPrice';
import BadgeIcon, { getBadgeRingClass } from '../../components/ui/BadgeIcon';
import { getBadgeTier } from '../../utils/badgePlans';
import Modal from '../../components/modal/Modal';
const VoiceMessage = ({ url, isMine, themeColor }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef(null);

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const onLoadedMetadata = () => {
    setDuration(audioRef.current.duration);
  };

  const onTimeUpdate = () => {
    setCurrentTime(audioRef.current.currentTime);
  };

  const onEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  return (
    <div className={`flex items-center gap-3 p-3 rounded-2xl min-w-[240px] max-w-full ${isMine ? 'text-white' : 'text-gray-800'}`}>
      <audio 
        ref={audioRef} 
        src={url} 
        onLoadedMetadata={onLoadedMetadata} 
        onTimeUpdate={onTimeUpdate}
        onEnded={onEnded}
      />
      
      {/* Play/Pause Button */}
      <button 
        onClick={togglePlay}
        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 shadow-sm ${isMine ? 'bg-white' : (themeColor || 'bg-blue-600') + ' text-white'}`}
        style={{ color: isMine ? (themeColor?.includes('#') ? themeColor : '') : 'white' }}
      >
        {isPlaying ? <IoPause size={20} /> : <IoPlay size={20} className="ml-1" />}
      </button>
      
      {/* Progress & Time */}
      <div className="flex-1 flex flex-col gap-1.5 pt-1">
        <div className="relative h-1.5 w-full bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
          <input 
            type="range"
            min="0"
            max={duration || 0}
            value={currentTime}
            onChange={handleSeek}
            className="absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div 
            className={`absolute top-0 left-0 h-full rounded-full transition-all duration-100 ${isMine ? 'bg-white' : (themeColor || 'bg-blue-600')}`}
            style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
          />
        </div>
        <div className="flex justify-between items-center text-[10px] font-medium opacity-80 mt-0.5">
          <span>{formatTime(currentTime)}</span>
          <div className="flex items-center gap-1">
            <IoMic size={10} />
            <span>{duration ? formatTime(duration) : '0:00'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const Chat = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.theme);

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [targetUser, setTargetUser] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const [roomId, setRoomId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [chatList, setChatList] = useState([]);
  const [isListLoading, setIsListLoading] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const normalizeOfferItem = (message = {}) => {
    const rawOffer = message.offer_item || message.offerItem || message.offerim || null;
    if (!rawOffer) return null;

    // API may return offer payload as JSON string in some responses.
    const parsedOffer =
      typeof rawOffer === 'string'
        ? (() => {
            try {
              return JSON.parse(rawOffer);
            } catch {
              return null;
            }
          })()
        : rawOffer;

    if (!parsedOffer || typeof parsedOffer !== 'object') return null;

    // `image` can be a direct URL or JSON string like: {"id":1703,"image":"https://..."}
    let normalizedImage = parsedOffer.image || parsedOffer.item_image || '';
    if (typeof normalizedImage === 'string') {
      const trimmed = normalizedImage.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const parsedImage = JSON.parse(trimmed);
          normalizedImage =
            parsedImage?.image ||
            parsedImage?.url ||
            parsedImage?.secure_url ||
            '';
        } catch {
          // keep original string if it's not valid JSON
          normalizedImage = trimmed;
        }
      }
    } else if (normalizedImage && typeof normalizedImage === 'object') {
      normalizedImage =
        normalizedImage?.image ||
        normalizedImage?.url ||
        normalizedImage?.secure_url ||
        '';
    }

    return {
      ...parsedOffer,
      image: normalizedImage,
      title: parsedOffer.title || parsedOffer.name || 'Item',
      price: parsedOffer.price ?? parsedOffer.offer_price ?? '',
    };
  };

  const handleSearchUsers = async (query) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    try {
      const { data } = await client.get(`/user/filterUsers?page=1&limit=10&username=${query}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const users = data?.data?.users || data?.users || data?.data || [];
      // Prevent starting chats with own account.
      setSearchResults(
        (Array.isArray(users) ? users : []).filter(
          (u) => String(u?.id) !== String(user?.id)
        )
      );
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const startNewChat = (selectedUser) => {
    if (String(selectedUser?.id) === String(user?.id)) {
      alert("You cannot message your own account.");
      return;
    }
    setIsSearchVisible(false);
    setSearchQuery('');
    setSearchResults([]);
    navigate(`/chat/${selectedUser.id}`);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages]);

  useEffect(() => {
    // Ensure socket is connected for active user
    if (user?.id) {
      socketService.connect(user.id);
    }
  }, [user]);

  const fetchChatList = async (showLoader = false) => {
    if (!token) return;
    if (showLoader) setIsListLoading(true);
    try {
      const { data } = await client.get('/api/v1/chat/list', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const rows = Array.isArray(data?.data) ? data.data : [];
      // Never show own account in sidebar chat list.
      setChatList(
        rows.filter((chat) => String(chat?.other_user_id) !== String(user?.id))
      );
    } catch (err) {
      console.error("Failed to fetch chat list:", err);
    } finally {
      setIsListLoading(false);
    }
  };

  // Load sidebar chat list once per auth/session (not on each user click)
  useEffect(() => {
    if (!token) return;
    fetchChatList(true);
  }, [token, user?.id]);

  useEffect(() => {
    if (!token) return;

    // Fetch target user details to show name/avatar
    const fetchTargetUser = async () => {
      if (!userId) return;
      try {
        const { data } = await client.get(`/user/getUser/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTargetUser(data?.user);
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    };

    fetchTargetUser();

    // Setup Socket Listeners
    socketService.on('room_joined', (data) => {
      setRoomId(data.roomId);
      setMessages((data.recentMessages || []).map((msg) => ({
        ...msg,
        offer_item: normalizeOfferItem(msg),
      })));
      
      // Emit a socket event to let the other user know we read these messages
      if (data.recentMessages?.length > 0 && userId) {
        socketService.emit('mark_read', { roomId: data.roomId, readerId: user.id });
      }
        if (data.recentMessages?.length > 0 && userId) {
          client.post('/api/v1/chat/mark-read', { otherUserId: userId }, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(err => console.error(err));
        }
    });

    socketService.on('messages_read', (data) => {
      // Update local state to show messages as read
     setMessages(prev => prev.map(m => 
          (String(m.sender_id) === String(user.id)) ? { ...m, is_read: true } : m
      ));
      // Also refresh the chat list to update unread counts indicator
      fetchChatList(false);
    });

    socketService.on('receive_message', (data) => {
      setMessages((prev) => {
        // Only append if it's not already in the list
        if (!prev.find(m => m.id === data.messageId)) {
          return [...prev, {
            id: data.messageId,
            sender_id: data.senderId,
            receiver_id: data.receiverId,
            content: data.content,
            message_type: data.messageType,
            offer_item: normalizeOfferItem(data),
            file_url: data.fileUrl,
            created_at: data.timestamp,
            room_id: data.roomId
          }];
        }
        return prev;
      });

      // Mark as read if the message is from the other user and we are currently in this chat
      if (String(data.senderId) !== String(user?.id) && userId) {
         socketService.emit('mark_read', { roomId: data.roomId, readerId: user.id });
         client.post('/api/v1/chat/mark-read', { messageId: data.messageId }, {
            headers: { Authorization: `Bearer ${token}` }
         }).catch(err => console.error(err));
      }

      // Refresh chat list to show latest message and update unread count
      fetchChatList(false);
    });

    socketService.on('message_error', (data) => {
      console.error('Socket message error:', data.message);
    });

    // Request to join room to get recent 10 messages
    if (userId) {
      socketService.emit('join_room', { otherUserId: userId });
    }

    return () => {
      socketService.off('room_joined');
      socketService.off('receive_message');
      socketService.off('messages_read');
      socketService.off('message_error');
    };
  }, [userId, token, user?.id]);

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (String(userId) === String(user?.id)) {
      alert("You cannot send messages to your own account.");
      return;
    }
    if (!inputText.trim() && !selectedFile) return;

    let finalContent = inputText.trim();
    let msgType = 'text';
    let fileUrl = '';

    if (selectedFile) {
      setIsUploading(true);
      try {
        if (selectedFile.type.startsWith('image/')) {
          fileUrl = await uploadImage(selectedFile, undefined, token);
          msgType = 'image';
        } else if (selectedFile.type.startsWith('video/')) {
          fileUrl = await uploadVideo(selectedFile, undefined, token);
          msgType = 'video';
        } else if (selectedFile.type.startsWith('audio/')) {
          fileUrl = await uploadFile(selectedFile, undefined, token);
          msgType = 'voice';
        } else {
          fileUrl = await uploadFile(selectedFile, undefined, token);
          msgType = 'file';
        }
        // No longer overriding finalContent here, we keep the user text
      } catch (error) {
        console.error("Error uploading file:", error);
        alert("Failed to upload file");
        setIsUploading(false);
        return;
      } finally {
        setIsUploading(false);
      }
    }

    const messageData = {
      receiverId: userId,
      content: finalContent, // This will be inputText.trim()
      messageType: selectedFile ? msgType : 'text', // Use file type if file, else text
      fileUrl: fileUrl, // This will be the uploaded file URL if a file was selected, otherwise empty
      fileType: selectedFile?.type,
      roomId: roomId
    };

    socketService.emit('send_message', messageData);
    setInputText('');
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    // Reset input so same file can be selected again if removed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const file = new File([audioBlob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
        setSelectedFile(file);
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Could not access microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const openOfferItemDetail = (offerItem) => {
    const itemId = offerItem?.item_id || offerItem?.id;
    if (!itemId) return;

    navigate(`/post/mondo-market/${itemId}`, {
      state: {
        item: {
          id: itemId,
          title: offerItem?.title || offerItem?.name || 'Item',
          name: offerItem?.title || offerItem?.name || 'Item',
          price: offerItem?.price ?? offerItem?.offer_price ?? '',
          image: offerItem?.image || '',
          images: offerItem?.image ? [{ image: offerItem.image }] : [],
        },
      },
    });
  };

  return (
    <div className="flex h-[calc(100vh-80px)] w-full max-w-7xl mx-auto bg-gray-50 dark:bg-dark_bg_1 overflow-hidden">
      {/* Sidebar: Chat List */}
      <div className={`w-full md:w-80 lg:w-96 flex-shrink-0 flex flex-col bg-white dark:bg-dark_bg_2 border-r border-gray-200 dark:border-gray-700 ${userId ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h1 className="text-xl font-bold dark:text-white">Messages</h1>
          <button 
            onClick={() => {
              setIsSearchVisible(!isSearchVisible);
              if (isSearchVisible) {
                setSearchQuery('');
                setSearchResults([]);
              }
            }}
            className={`flex items-center gap-1 text-sm font-medium px-3 py-1.5 rounded-full text-white transition-opacity hover:opacity-90 ${theme.bgColor}`}
          >
            {isSearchVisible ? <IoCloseCircle size={18} /> : <IoAdd size={18} />} {isSearchVisible ? 'Cancel' : 'New Chat'}
          </button>
        </div>

        {isSearchVisible && (
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-dark_bg_3">
            <div className="relative">
              <IoSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by username..."
                value={searchQuery}
                onChange={(e) => handleSearchUsers(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-dark_bg_2 dark:text-white focus:outline-none focus:ring-2"
                style={{ '--tw-ring-color': theme.bgColor }}
              />
            </div>
            
            {searchQuery.trim() && (
              <div className="mt-3 max-h-48 overflow-y-auto flex flex-col gap-1">
                {isSearching ? (
                  <p className="text-center text-xs text-gray-500 py-2">Searching...</p>
                ) : searchResults.length > 0 ? (
                  searchResults.map(userItem => {
                    const badgeTier = getBadgeTier(userItem);
                    const avatarRing = badgeTier ? getBadgeRingClass(badgeTier) : "";
                    return (
                    <div 
                      key={userItem.id} 
                      onClick={() => startNewChat(userItem)}
                      className="flex items-center p-2 hover:bg-gray-200 dark:hover:bg-dark_bg_4 rounded-lg cursor-pointer transition-colors"
                    >
                      {userItem.image || userItem.profile_image ? (
                        <img src={userItem.image || userItem.profile_image} className={`w-8 h-8 rounded-full object-cover mr-3 bg-gray-200 ${avatarRing}`} alt="avatar" />
                      ) : (
                        <div className={`w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center mr-3 font-bold text-gray-600 dark:text-gray-300 text-xs ${avatarRing}`}>
                          {userItem.username?.charAt(0)?.toUpperCase()}
                        </div>
                      )}
                      <span className="font-medium text-sm text-gray-800 dark:text-gray-100 flex items-center gap-1">
                        {userItem.username}
                        {badgeTier && <BadgeIcon tier={badgeTier} />}
                      </span>
                    </div>
                  );})
                ) : (
                  <p className="text-center text-xs text-gray-500 py-2">No users found.</p>
                )}
              </div>
            )}
          </div>
        )}
        {!isSearchVisible && (
          <div className="flex-1 overflow-y-auto">
          {isListLoading ? (
             <div className="p-4 text-center text-gray-500">Loading chats...</div>
          ) : chatList.length === 0 ? (
             <div className="p-4 text-center text-gray-500">No conversations yet</div>
          ) : (
            chatList.map((chat) => {
              const chatBadgeTier = getBadgeTier(chat);
              const chatAvatarRing = chatBadgeTier ? getBadgeRingClass(chatBadgeTier) : "";
              return (
              <div 
                key={chat.other_user_id}
                onClick={() => navigate(`/chat/${chat.other_user_id}`)}
                className={`flex items-center p-4 cursor-pointer transition-colors border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-dark_bg_3 ${String(userId) === String(chat.other_user_id) ? 'bg-gray-100 dark:bg-dark_bg_4 border-l-4' : ''}`}
                style={{ borderLeftColor: String(userId) === String(chat.other_user_id) ? theme.bgColor : 'transparent' }}
              >
                <div className="relative mr-3 shrink-0">
                    {chat.profile_image ? (
                    <img src={chat.profile_image} alt="" className={`w-12 h-12 rounded-full object-cover ${chatAvatarRing}`} />
                    ) : (
                    <div className={`w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center font-bold text-gray-500 ${chatAvatarRing}`}>
                        {chat.username?.charAt(0).toUpperCase()}
                    </div>
                    )}
                    {chat.unread_count > 0 && (
                        <div className="absolute -top-1 right-0 w-5 h-5 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-white dark:border-dark_bg_2 font-bold">
                            {chat.unread_count}
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className={`font-semibold text-sm truncate flex items-center gap-1 ${chat.unread_count > 0 ? 'text-black dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                        <span>{chat.username}</span>
                        {chatBadgeTier && <BadgeIcon tier={chatBadgeTier} />}
                    </h3>
                    <span className="text-[10px] text-gray-400">
                      {new Date(chat.created_at).toLocaleDateString() === new Date().toLocaleDateString() 
                        ? new Date(chat.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : new Date(chat.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <p className={`text-xs truncate ${chat.unread_count > 0 ? 'font-bold text-gray-800 dark:text-gray-100' : 'text-gray-500 dark:text-gray-400'}`}>
                    {chat.message_type === 'voice'
                      ? 'Voice message'
                      : chat.message_type === 'image'
                      ? 'Image'
                      : chat.message_type === 'video'
                      ? 'Video'
                      : normalizeOfferItem(chat)
                      ? 'Offer item'
                      : chat.content}
                  </p>
                </div>
              </div>
            );})
          )}
        </div>
        )}
      </div>

      {/* Main Chat Area */}
      <div className={`flex-1 flex flex-col bg-white dark:bg-dark_bg_2 ${userId ? 'flex' : 'hidden md:flex items-center justify-center'}`}>
        {!userId ? (
            <div className="text-center p-8">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 opacity-20 ${theme.bgColor}`}>
                    <IoSend size={40} className="text-white transform -rotate-45" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">Your Messages</h2>
                <p className="text-gray-500 dark:text-gray-400">Select a conversation to start chatting</p>
            </div>
        ) : (
          <>
            {/* Header */}
            {(() => {
              const targetBadgeTier = getBadgeTier(targetUser);
              const targetAvatarRing = targetBadgeTier ? getBadgeRingClass(targetBadgeTier) : "";
              return (
              <div className={`flex items-center p-4 border-b border-gray-200 dark:border-gray-700 ${theme.bgColor} text-white`}>
                <button onClick={() => navigate('/chat')} className="p-2 mr-2 md:hidden hover:bg-black/10 rounded-full transition-colors">
                  <FaArrowLeft />
                </button>
                {targetUser?.image || targetUser?.profile_image ? (
                  <img src={targetUser.image || targetUser.profile_image} alt="User avatar" className={`w-10 h-10 rounded-full object-cover mr-3 bg-white ${targetAvatarRing}`} />
                ) : (
                  <div className={`w-10 h-10 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center mr-3 font-bold ${targetAvatarRing}`}>
                    {targetUser?.username?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <h2 className="font-semibold text-lg">{targetUser?.username || 'Loading user...'}</h2>
                  {targetBadgeTier && <BadgeIcon tier={targetBadgeTier} />}
                </div>
              </div>
              );
            })()}

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-gray-50 dark:bg-dark_bg_1">
        {messages.map((msg, idx) => {
          const isMine = String(msg.sender_id) === String(user?.id);
          return (
            <div key={msg.id || idx} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[80%] rounded-2xl px-4 py-2 shadow-sm ${
                  isMine 
                    ? `${theme.bgColor} text-white rounded-br-sm` 
                    : 'bg-white dark:bg-dark_bg_3 text-gray-800 dark:text-gray-100 rounded-bl-sm border border-gray-200 dark:border-gray-700'
                }`}
              >
                {msg.message_type === 'image' && (msg.file_url || msg.image_url) ? (
                  <div className="flex flex-col">
                    <img src={msg.file_url || msg.image_url} alt="Upload" className="rounded-lg object-contain max-h-60 mb-2" />
                    {msg.content && (
                      <p className="break-words mt-1">{msg.content}</p>
                    )}
                  </div>
                ) : msg.message_type === 'video' && (msg.file_url || msg.video_url) ? (
                   <div className="flex flex-col">
                    <video src={msg.file_url || msg.video_url} controls className="rounded-lg max-h-60 mb-2" />
                    {msg.content && (
                      <p className="break-words mt-1">{msg.content}</p>
                    )}
                  </div>
                ) : msg.message_type === 'voice' && (msg.file_url || msg.voice_url) ? (
                  <div className="flex flex-col">
                    <VoiceMessage url={msg.file_url || msg.voice_url} isMine={isMine} themeColor={theme.bgColor} />
                    {msg.content && (
                      <p className="break-words mt-1">{msg.content}</p>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {(msg.content || msg.offer_item) && (
                      <p className="break-words">
                        {msg.content || 'I can offer this item'}
                      </p>
                    )}
                    {msg.offer_item && (
                      <div
                        className={`rounded-xl p-3 border cursor-pointer transition-opacity hover:opacity-90 ${isMine ? 'border-white/30 bg-white/10' : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-dark_bg_4'}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => openOfferItemDetail(msg.offer_item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openOfferItemDetail(msg.offer_item);
                          }
                        }}
                      >
                        <p className="text-xs opacity-80 mb-1">Offer Item</p>
                        <div className="flex items-center gap-3">
                          {msg.offer_item?.image ? (
                            <img
                              src={msg.offer_item.image}
                              alt={msg.offer_item?.title || 'Offer item'}
                              className="w-12 h-12 object-cover rounded-md"
                            />
                          ) : null}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">
                              {msg.offer_item?.title || 'Item'}
                            </p>
                            {msg.offer_item?.price ? (
                              <p className="text-xs opacity-90">{formatMondoPrice(msg.offer_item.price)}</p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <div className={`flex items-center gap-1 mt-1 justify-end ${isMine ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                  <span className="text-[10px] block">
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {isMine && (
                    <span className="text-[12px]">
                      {msg.is_read ? <IoCheckmarkDone className="text-blue-600" /> : <IoCheckmark />}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-dark_bg_2">
        {previewUrl && (
          <div className="mb-3 relative inline-block">
            {selectedFile?.type?.startsWith('image/') ? (
              <img src={previewUrl} alt="Preview" className="h-20 w-20 object-cover rounded-lg border border-gray-300 dark:border-gray-600" />
            ) : selectedFile?.type?.startsWith('audio/') ? (
              <div className="h-20 w-40 flex items-center justify-center bg-gray-100 dark:bg-dark_bg_3 rounded-lg border border-gray-300 dark:border-gray-600 px-2">
                <audio src={previewUrl} controls className="w-full h-8" />
              </div>
            ) : (
              <div className="h-20 w-20 flex items-center justify-center bg-gray-100 dark:bg-dark_bg_3 rounded-lg border border-gray-300 dark:border-gray-600">
                <IoVideocamOutline size={30} className="text-gray-500" />
              </div>
            )}
            <button 
              onClick={removeSelectedFile}
              className="absolute -top-2 -right-2 text-red-500 bg-white dark:bg-dark_bg_2 rounded-full shadow-md hover:text-red-600 transition-colors"
            >
              <IoCloseCircle size={24} />
            </button>
          </div>
        )}

        <form onSubmit={handleSendMessage} className="flex items-center gap-2 min-w-0">
          <button 
             type="button"
             onClick={() => fileInputRef.current?.click()}
             disabled={isUploading || isRecording}
             className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark_bg_3 rounded-full transition-colors border border-gray-300 dark:border-gray-600 flex items-center justify-center"
          >
             <IoAdd size={24} />
          </button>

          <button 
             type="button"
             onClick={isRecording ? stopRecording : startRecording}
             disabled={isUploading}
             className={`p-2 rounded-full transition-colors border border-gray-300 dark:border-gray-600 flex items-center justify-center ${isRecording ? 'text-red-500 animate-pulse bg-red-50' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark_bg_3'}`}
          >
             {isRecording ? <IoStopCircle size={24} /> : <IoMic size={24} />}
          </button>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            className="hidden" 
            accept="image/*,video/*"
          />

          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isUploading ? "Uploading..." : isRecording ? "Recording..." : "Type a message..."}
              disabled={isUploading || isRecording}
              className="w-full min-w-0 pr-12 pl-4 py-2.5 bg-gray-100 dark:bg-dark_bg_3 text-gray-800 dark:text-white rounded-full outline-none focus:ring-2 focus:ring-opacity-50 transition-all border border-transparent focus:border-gray-300 dark:focus:border-gray-600 disabled:opacity-50"
              style={{ '--tw-ring-color': theme.bgColor }}
            />
            <button
              type="submit"
              disabled={(!inputText.trim() && !selectedFile) || isUploading}
              className={`absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center text-white transition-opacity ${(!inputText.trim() && !selectedFile) || isUploading ? 'opacity-50 cursor-not-allowed bg-gray-400' : 'hover:opacity-90 bg-yellow-500'}`}
            >
              <IoSend className="ml-0.5" />
            </button>
          </div>
        </form>
      </div>
      </>
        )}
      </div>



    </div>
  );
};

export default Chat;
