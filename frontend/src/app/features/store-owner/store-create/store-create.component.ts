import { Component, AfterViewInit, Input, Output, EventEmitter, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { StoreService, Store } from '../../../core/store.service';

@Component({
  selector: 'app-store-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './store-create.component.html',
  styleUrls: ['./store-create.component.css']
})
export class StoreCreateComponent implements AfterViewInit, OnDestroy {
  @Input() ownerEmail = '';
  @Input() existingStore: Store | null = null;
  @Output() saved = new EventEmitter<Store>();

  name = '';
  description = '';
  address = '';
  lat = 13.1391;  // default center: Oas, Albay
  lng = 123.5171;
  saving = false;
  error = '';

  private map!: L.Map;
  private marker!: L.Marker;

  constructor(private storeService: StoreService) {}

  ngAfterViewInit(): void {
    if (this.existingStore) {
      this.name = this.existingStore.name;
      this.description = this.existingStore.description || '';
      this.address = this.existingStore.address || '';
      this.lat = this.existingStore.lat ?? this.lat;
      this.lng = this.existingStore.lng ?? this.lng;
    }
    this.initMap();
  }

  private initMap(): void {
    this.map = L.map('store-map').setView([this.lat, this.lng], 14);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(this.map);

    this.marker = L.marker([this.lat, this.lng], { draggable: true }).addTo(this.map);

    this.marker.on('dragend', () => {
      const pos = this.marker.getLatLng();
      this.lat = pos.lat;
      this.lng = pos.lng;
    });

    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.lat = e.latlng.lat;
      this.lng = e.latlng.lng;
      this.marker.setLatLng(e.latlng);
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  onSubmit(): void {
    if (!this.name.trim()) {
      this.error = 'Store name is required.';
      return;
    }
    this.saving = true;
    this.error = '';

    const payload: Store = {
      name: this.name,
      description: this.description,
      address: this.address,
      lat: this.lat,
      lng: this.lng,
      ownerEmail: this.ownerEmail,
      status: this.existingStore?.status || 'pending'
    };

    const request$ = this.existingStore?._id
      ? this.storeService.updateStore(this.existingStore._id, payload)
      : this.storeService.createStore(payload);

    request$.subscribe({
      next: (store) => {
        this.saving = false;
        this.saved.emit(store);
      },
      error: (err) => {
        console.error('Store save failed:', err);
        this.saving = false;
        this.error = 'Could not save store. Try again.';
      }
    });
  }
}