import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-page-card',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './page-card.html',
  styleUrl: './page-card.scss'
})
export class PageCard {
  @Input() title = 'Section';
  @Input() titleKey = '';
  @Input() description = '';
  @Input() descriptionKey = '';
}
