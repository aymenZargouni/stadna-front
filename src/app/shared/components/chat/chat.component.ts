import { Component, OnInit, OnDestroy } from '@angular/core';
import { ChatService, ChatMessage } from '../../services/chat.service';
import { AuthService } from '../../../auth/services/auth.service';
import { MatchService } from '../../services/match.service';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {
  messages: ChatMessage[] = [];
  newMessage: string = '';
  isOpen: boolean = false;
  currentUserId: number | null = null;
  currentUsername: string | null = null;
  public currentTeamId: number | null = null;
  public currentMatchId: number | null = null;
  // Store all joined matches for this user so they can switch chats
  public joinedChats: Map<number, { matchId: number; teamId: number }> = new Map();
  isRecording: boolean = false;
  mediaRecorder: MediaRecorder | null = null;
  audioChunks: Blob[] = [];
  
  // Public method to be called from parent components - stores match chat info but doesn't auto-open
  public openChatForMatch(matchId: number | undefined, teamId: number | undefined): void {
    if (matchId && teamId) {
      this.joinedChats.set(matchId, { matchId, teamId });
      this.saveChatState();
    }
  }

  public switchToMatchChat(matchId: number): void {
    const chatInfo = this.joinedChats.get(matchId);
    if (chatInfo) {
      this.currentMatchId = chatInfo.matchId;
      this.currentTeamId = null; // Ensure we send messages to the MATCH, not the TEAM
      this.isOpen = true;
      this.messages = [];
      this.saveChatState();
      
      // Subscribe to match channel
      this.chatService.subscribeToMatch(chatInfo.matchId);
      
      // Load chat history
      this.chatService.getMatchChatHistory(chatInfo.matchId).subscribe(
        (messages: ChatMessage[]) => {
          this.messages = messages;
          this.scrollToBottom();
        },
        (error: any) => {
          console.error('Error loading match chat history:', error);
        }
      );
    }
  }

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private matchService: MatchService
  ) {}

  ngOnInit(): void {
    const session = this.authService.session;
    if (session && this.authService.isAuthenticated) {
      this.currentUserId = session.userId;
      this.currentUsername = session.username;
      this.chatService.connect(this.currentUserId);
      this.chatService.messages$.subscribe((message: ChatMessage) => {
        console.log('Received WebSocket message:', message);
        
        // Ignore structural notifications from being rendered as chat messages
        if (message.type === 'notification') {
          console.log('Skipping notification payload in chat window');
          return;
        }

        // Avoid duplicates: if we already have a recent audio message from ourselves, replace it with server message
        if (message.type === 'audio' && message.senderId === this.currentUserId) {
          const existingIndex = this.messages.findIndex(m => 
            m.type === 'audio' && m.senderId === this.currentUserId
          );
          if (existingIndex !== -1) {
            console.log('Replacing local audio message with server message');
            this.messages[existingIndex] = message;
            return;
          }
        }
        
        // Also check if this exact message already exists (by timestamp and sender)
        const duplicate = this.messages.find(m => 
          m.timestamp === message.timestamp && 
          m.senderId === message.senderId &&
          m.type === message.type
        );
        if (duplicate) {
          console.log('Skipping duplicate message');
          return;
        }
        
        // Ensure audioUrl is a full URL for receiving messages
        if (message.type === 'audio' || message.type === 'team_audio' || message.type === 'match_audio' || message.messageType === 'AUDIO') {
          if (message.audioUrl && !message.audioUrl.startsWith('http') && !message.audioUrl.startsWith('blob:')) {
            message.audioUrl = 'http://localhost:8081' + message.audioUrl;
          }
        }
        
        console.log('Adding message to chat:', message.type, 'audioUrl:', message.audioUrl);
        this.messages.push(message);
        this.scrollToBottom();
      });
      
      // Restore chat state from localStorage
      this.restoreChatState();
      
      // Sync actual match participation
      this.syncJoinedChats();
    }
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
  }

  // Open chat for team (used internally)
  openTeamChat(teamId: number): void {
    this.currentTeamId = teamId;
    this.currentMatchId = null;
    this.isOpen = true;
    this.messages = [];
    
    // Save chat state to localStorage
    this.saveChatState();
    
    // Subscribe to team chat
    this.chatService.subscribeToTeam(teamId);
    
    // Load chat history
    this.chatService.getTeamChatHistory(teamId).subscribe(
      (messages: ChatMessage[]) => {
        this.messages = messages;
        this.scrollToBottom();
      },
      (error: any) => {
        console.error('Error loading team chat history:', error);
      }
    );
  }

  // Open chat for match (used internally)
  openMatchChat(matchId: number): void {
    this.currentMatchId = matchId;
    this.currentTeamId = null;
    this.isOpen = true;
    this.messages = [];
    
    // Subscribe to match chat
    this.chatService.subscribeToMatch(matchId);
    
    // Load chat history
    this.chatService.getMatchChatHistory(matchId).subscribe(
      (messages: ChatMessage[]) => {
        this.messages = messages;
        this.scrollToBottom();
      },
      (error: any) => {
        console.error('Error loading match chat history:', error);
      }
    );
  }

  // Leave team chat (clear state and unsubscribe)
  leaveTeamChat(): void {
    if (this.currentTeamId) {
      this.chatService.unsubscribeFromTeam(this.currentTeamId);
    }
    // Remove from joined chats
    if (this.currentMatchId) {
      this.joinedChats.delete(this.currentMatchId);
    }
    this.currentTeamId = null;
    this.currentMatchId = null;
    this.messages = [];
    this.isOpen = false;
    this.saveChatState();
  }

  // Leave match chat (clear state and unsubscribe)
  leaveMatchChat(): void {
    if (this.currentMatchId) {
      this.chatService.unsubscribeFromMatch(this.currentMatchId);
      this.joinedChats.delete(this.currentMatchId);
    }
    if (this.currentTeamId) {
      this.chatService.unsubscribeFromTeam(this.currentTeamId);
    }
    this.currentTeamId = null;
    this.currentMatchId = null;
    this.messages = [];
    this.isOpen = false;
    this.saveChatState();
  }

  // Send text message
  sendMessage(): void {
    if (!this.newMessage.trim() || !this.currentUserId) return;

    if (this.currentTeamId) {
      this.chatService.sendTeamMessage(this.currentTeamId, this.currentUserId, this.newMessage);
    } else if (this.currentMatchId) {
      this.chatService.sendMatchMessage(this.currentMatchId, this.currentUserId, this.newMessage);
    } else {
      console.log('No team or match selected for message');
    }

    this.newMessage = '';
  }

  // Start recording audio
  startRecording(): void {
    if (this.isRecording) return;
    
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        this.mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
        this.audioChunks = [];
        
        this.mediaRecorder.ondataavailable = (event: BlobEvent) => {
          if (event.data.size > 0) {
            this.audioChunks.push(event.data);
          }
        };
        
        this.mediaRecorder.onstop = () => {
          // Stop all tracks
          this.mediaRecorder?.stream.getTracks().forEach(track => track.stop());
          
          if (this.audioChunks.length > 0) {
            const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
            console.log('Audio blob created, size:', audioBlob.size);
            this.uploadAudio(audioBlob);
          } else {
            console.log('No audio chunks recorded');
          }
        };
        
        // Request data every 100ms to ensure we get chunks
        this.mediaRecorder.start(100);
        this.isRecording = true;
        console.log('Recording started');
      })
      .catch(error => {
        console.error('Error accessing microphone:', error);
        alert('Could not access microphone. Please allow microphone access.');
      });
  }

  // Stop recording audio
  stopRecording(): void {
    if (this.mediaRecorder && this.isRecording) {
      this.isRecording = false;
      this.mediaRecorder.stop();
    }
  }

  // Upload audio file - uploads to backend, then sends URL via WebSocket
  uploadAudio(audioBlob: Blob): void {
    // Create a local blob URL for immediate playback
    const localAudioUrl = URL.createObjectURL(audioBlob);
    
    // Add the audio message locally immediately so user sees it
    const localMessage: ChatMessage = {
      type: 'audio',
      content: '',
      audioUrl: localAudioUrl,
      senderId: this.currentUserId!,
      timestamp: new Date().toISOString()
    };
    this.messages.push(localMessage);
    this.scrollToBottom();
    
    // Upload audio file to backend
    const file = new File([audioBlob], 'voice_message.webm', { type: 'audio/webm' });
    this.chatService.uploadAudio(file).subscribe({
      next: (response) => {
        const serverAudioUrl = response.audioUrl;
        console.log('Audio uploaded to server:', serverAudioUrl);
        
        // Update the local message with the server URL
        const msgIndex = this.messages.indexOf(localMessage);
        if (msgIndex !== -1) {
          const oldUrl = this.messages[msgIndex].audioUrl;
          this.messages[msgIndex].audioUrl = 'http://localhost:8081' + serverAudioUrl;
          
          // Revoke the local blob URL to free memory
          if (oldUrl && oldUrl.startsWith('blob:')) {
            URL.revokeObjectURL(oldUrl);
          }
        }
        
        // Send audio message via WebSocket with the server URL so it gets saved in DB
        if (this.currentTeamId && this.currentUserId) {
          this.chatService.sendTeamAudioMessage(this.currentTeamId, this.currentUserId, 'http://localhost:8081' + serverAudioUrl);
        } else if (this.currentMatchId && this.currentUserId) {
          this.chatService.sendMatchAudioMessage(this.currentMatchId, this.currentUserId, 'http://localhost:8081' + serverAudioUrl);
        }
      },
      error: (err) => {
        console.error('Failed to upload audio:', err);
        // Fallback: send as text notification
        if (this.currentTeamId && this.currentUserId) {
          this.chatService.sendTeamMessage(this.currentTeamId, this.currentUserId, '🎤 Voice message (upload failed)');
        } else if (this.currentMatchId && this.currentUserId) {
          this.chatService.sendMatchMessage(this.currentMatchId, this.currentUserId, '🎤 Voice message (upload failed)');
        }
      }
    });
  }

  // Toggle chat panel
  toggleChat(): void {
    this.isOpen = !this.isOpen;
    // When opening, reset to chat list view and sync matches
    if (this.isOpen) {
      this.currentTeamId = null;
      this.currentMatchId = null;
      this.messages = [];
      this.syncJoinedChats();
    }
  }

  // Sync actual match participation from server
  public syncJoinedChats(): void {
    if (!this.currentUserId) return;

    this.matchService.getUserJoinedMatches(this.currentUserId).subscribe({
      next: (joined) => {
        // Clear previous and rebuild based on actual server state
        const freshChats = new Map<number, { matchId: number; teamId: number }>();
        joined.forEach(item => {
          freshChats.set(item.matchId, { matchId: item.matchId, teamId: item.teamId });
        });
        this.joinedChats = freshChats;
        this.saveChatState();
      },
      error: (err) => console.error('Failed to sync joined chats:', err)
    });
  }

  // Back to chat list (deselect current chat)
  backToChatList(): void {
    this.currentTeamId = null;
    this.currentMatchId = null;
    this.messages = [];
    this.saveChatState();
  }

  // Close chat
  closeChat(): void {
    this.isOpen = false;
    // Don't clear IDs - keep them so chat can be restored on refresh
    this.saveChatState();
  }

  // Check if message is from current user
  isSelf(message: any): boolean {
    const senderId = message.senderId || message.sender?.id;
    return Number(senderId) === Number(this.currentUserId);
  }

  // Get message type class
  getMessageTypeClass(message: any): string {
    if (message.type === 'system' || message.messageType === 'SYSTEM') {
      return 'system-message';
    }
    if (this.isSelf(message)) {
      return 'user-message own-message';
    }
    return 'user-message';
  }

  // Get message sender name
  getSenderName(message: any): string {
    if (message.type === 'system' || message.messageType === 'SYSTEM') {
      return 'System';
    }
    // Check if message is from current user
    if (this.isSelf(message)) {
      return this.currentUsername || 'You';
    }
    const senderId = message.senderId || message.sender?.id;
    const senderName = message.senderUsername || message.sender?.username;
    
    // Priority: Explicit senderUsername > Nested sender object > Fallback
    return senderName || (senderId ? 'User ' + senderId : 'Unknown User');
  }

  // Toggle audio playback
  toggleAudio(audio: HTMLAudioElement): void {
    if (audio.paused) {
      // Pause all other audio elements first for better UX
      const allAudios = document.querySelectorAll('audio');
      allAudios.forEach(a => {
        if (a !== audio) {
          a.pause();
          a.currentTime = 0;
        }
      });
      
      audio.play().catch(error => {
        console.error('Audio playback failed:', error);
        if (error.name === 'NotSupportedError') {
          alert('Could not play audio. The file format may not be supported or the file is missing.');
        }
      });
    } else {
      audio.pause();
    }
  }

  // Scroll to bottom of messages
  private scrollToBottom(): void {
    setTimeout(() => {
      const messagesContainer = document.getElementById('messages-container');
      if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      }
    }, 100);
  }

  // Handle Enter key in message input
  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  // Save chat state to localStorage
  private saveChatState(): void {
    const state = {
      currentTeamId: this.currentTeamId,
      currentMatchId: this.currentMatchId,
      isOpen: this.isOpen,
      joinedChats: Array.from(this.joinedChats.entries())
    };
    const key = `stadna.chat.state.${this.currentUserId}`;
    localStorage.setItem(key, JSON.stringify(state));
  }

  // Restore chat state from localStorage
  private restoreChatState(): void {
    const key = `stadna.chat.state.${this.currentUserId}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        const state = JSON.parse(saved);
        // Restore joined chats map
        if (state.joinedChats) {
          this.joinedChats = new Map(state.joinedChats);
        }
        // Force list view on start by not restoring active IDs
        this.currentTeamId = null;
        this.currentMatchId = null;
      } catch (e) {
        console.error('Error restoring chat state:', e);
      }
    }
  }
}
