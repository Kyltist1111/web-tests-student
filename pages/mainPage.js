//главная страница TestBoard
import { BasePage } from './basePage.js'; //баз. класс

export class MainPage extends BasePage {
  constructor(page) {
    super(page);
    // Локатор кнопки входа на главной странице
    this.loginButtonDesktop = page.locator('[data-marker="login-button-desktop"]');
    // Локаторы для меню пользователя
    this.userMenuButton = page.locator('[data-marker="user-menu-button"]'); 
    this.profileLink = page.locator('[data-marker="profile-link"]'); 
  }

  //метод клика по кнопке с локатором выше
  async openLogin() {
    await this.loginButtonDesktop.click();
  }

  //метод для открытия профиля после входа
  async openProfile() {
    await this.userMenuButton.click();
    await this.profileLink.click();
  }
}