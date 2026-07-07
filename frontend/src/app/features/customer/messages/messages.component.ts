import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MessageService, Conversation, Message } from '../../../core/message.service';
import { AuthService } from '../../../core/auth.service';
import { StoreService } from '../../../core/store.service';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.css']
})
export class MessagesComponent implements OnInit {
  conversations: Conversation[] = [];
  activeConversation: Conversation | null = null;
  thread: Message[] = [];
  newMessage = '';
  loading = true;
  customerEmail = '';

  constructor(
    private messageService: MessageService,
    private authService: AuthService,
    private storeService: StoreService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (!user) { this.loading = false; return; }
    this.customerEmail = user.email;

    const requestedStoreId = this.route.snapshot.queryParamMap.get('storeId');

    this.messageService.getConversations(this.customerEmail).subscribe({
      next: (convos) => {
        this.conversations = convos;
        this.loading = false;

        if (requestedStoreId) {
          const existing = convos.find(c => c.storeId === requestedStoreId);
          if (existing) {
            this.openConversation(existing);
          } else {
            this.startNewConversation(requestedStoreId);
          }
        } else if (convos.length > 0) {
          this.openConversation(convos[0]);
        }
      },
      error: () => { this.loading = false; }
    });
  }

  startNewConversation(storeId: string): void {
    this.storeService.getStoreById(storeId).subscribe({
      next: (store) => {
        const newConvo: Conversation = {
          storeId,
          storeName: store?.name || 'Store'
        };
        this.conversations = [newConvo, ...this.conversations];
        this.activeConversation = newConvo;
        this.thread = [];
      },
      error: (err) => console.error('Failed to load store:', err)
    });
  }

  openConversation(convo: Conversation): void {
    this.activeConversation = convo;
    this.messageService.getThread(convo.storeId, this.customerEmail).subscribe({
      next: (messages) => { this.thread = messages; },
      error: (err) => console.error('Failed to load thread:', err)
    });
  }

  send(): void {
    const text = this.newMessage.trim();
    if (!text || !this.activeConversation) return;

    const message: Message = {
      storeId: this.activeConversation.storeId,
      customerEmail: this.customerEmail,
      sender: 'customer',
      text
    };

    this.messageService.sendMessage(message).subscribe({
      next: (sent) => {
        this.thread = [...this.thread, sent];
        this.newMessage = '';
      },
      error: (err) => console.error('Failed to send message:', err)
    });
  }
}