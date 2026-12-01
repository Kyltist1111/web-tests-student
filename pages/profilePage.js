import { BasePage } from './basePage.js';

export class ProfilePage extends BasePage {
  constructor(page) {
    super(page);
    // локатор не нашла, нашла span, который содержит текст email
    this.email = page.getByText(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  }
}