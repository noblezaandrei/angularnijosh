import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService, StoreConversation, Message } from '../../../core/message.service';

@Component({
  selector: 'app-store-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './store-messages.component.html',
  styleUrls: ['./store-messages.component.css']
})
export class StoreMessagesComponent implements OnChanges {
  @Input() storeId: string | undefined;

  conversations: StoreConversation[] = [];
  activeCustomerEmail: string | null = null;
  thread: Message[] = [];
  newMessage = '';
  loading = true;

  constructor(private messageService: MessageService) {}

  ngOnChanges(): void {
    if (this.storeId) this.loadConversations();
  }

  loadConversations(): void {
    this.loading = true;
    this.messageService.getStoreConversations(this.storeId!).subscribe({
      next: (convos) => {
        this.conversations = convos;
        this.loading = false;
        if (convos.length > 0) this.openConversation(convos[0].customerEmail);
      },
      error: () => { this.loading = false; }
    });
  }

  openConversation(customerEmail: string): void {
    this.activeCustomerEmail = customerEmail;
    this.messageService.getThread(this.storeId!, customerEmail).subscribe({
      next: (messages) => { this.thread = messages; },
      error: (err) => console.error('Failed to load thread:', err)
    });
  }

  send(): void {
    const text = this.newMessage.trim();
    if (!text || !this.activeCustomerEmail || !this.storeId) return;

    const message: Message = {
      storeId: this.storeId,
      customerEmail: this.activeCustomerEmail,
      sender: 'store-owner',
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