import { App, PluginSettingTab, Setting } from "obsidian";
import TimeRulerPlugin from "./main";
import {
	TimeRulerSettings,
	DEFAULT_SETTINGS,
} from "./timeCalculator";

export class TimeRulerSettingTab extends PluginSettingTab {
	plugin: TimeRulerPlugin;

	constructor(app: App, plugin: TimeRulerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		// 标题
		containerEl.createEl('h2', { text: '时间标尺设置' });

		// 启用/禁用开关
		new Setting(containerEl)
			.setName('显示时间标尺')
			.setDesc('在编辑器行尾显示预估的口播时长')
			.addToggle((toggle) => toggle
				.setValue(this.plugin.settings.showTimeRuler)
				.onChange(async (value) => {
					this.plugin.settings.showTimeRuler = value;
					await this.plugin.saveSettings();
				}));

		// 必需标签
		new Setting(containerEl)
			.setName('必需标签')
			.setDesc('只对包含此标签的文档显示时间标尺（留空=所有文档都显示）')
			.addText((text) => text
				.setValue(this.plugin.settings.requiredTag)
				.setPlaceholder('例如：script')
				.onChange(async (value) => {
					this.plugin.settings.requiredTag = value.trim();
					await this.plugin.saveSettings();
				}))
			.addExtraButton((button) => button
				.setIcon('reset')
				.setTooltip('清空')
				.onClick(async () => {
					this.plugin.settings.requiredTag = DEFAULT_SETTINGS.requiredTag;
					await this.plugin.saveSettings();
					this.display();
				}));

		// 语速设置 - 数字输入
		new Setting(containerEl)
			.setName('语速（字/分钟）')
			.setDesc('每分钟朗读的 CJK 字符数')
			.addText((text) => text
				.setValue(this.plugin.settings.speakingRate.toString())
				.setPlaceholder('250')
				.onChange(async (value) => {
					const num = parseInt(value);
					if (!isNaN(num) && num >= 50 && num <= 1000) {
						this.plugin.settings.speakingRate = num;
						await this.plugin.saveSettings();
					}
				}))
			.addExtraButton((button) => button
				.setIcon('reset')
				.setTooltip('重置为默认值')
				.onClick(async () => {
					this.plugin.settings.speakingRate = DEFAULT_SETTINGS.speakingRate;
					await this.plugin.saveSettings();
					this.display();
				}));

		// 停顿时长设置 - 数字输入
		new Setting(containerEl)
			.setName('停顿时长（秒）')
			.setDesc('每隔几行的小停顿时长')
			.addText((text) => text
				.setValue(this.plugin.settings.pauseDuration.toString())
				.setPlaceholder('1.0')
				.onChange(async (value) => {
					const num = parseFloat(value);
					if (!isNaN(num) && num >= 0 && num <= 10) {
						this.plugin.settings.pauseDuration = num;
						await this.plugin.saveSettings();
					}
				}))
			.addExtraButton((button) => button
				.setIcon('reset')
				.setTooltip('重置为默认值')
				.onClick(async () => {
					this.plugin.settings.pauseDuration = DEFAULT_SETTINGS.pauseDuration;
					await this.plugin.saveSettings();
					this.display();
				}));

		// 停顿间隔设置 - 数字输入
		new Setting(containerEl)
			.setName('停顿间隔（行数）')
			.setDesc('每隔多少行添加一次停顿')
			.addText((text) => text
				.setValue(this.plugin.settings.pauseInterval.toString())
				.setPlaceholder('5')
				.onChange(async (value) => {
					const num = parseInt(value);
					if (!isNaN(num) && num >= 1 && num <= 50) {
						this.plugin.settings.pauseInterval = num;
						await this.plugin.saveSettings();
					}
				}))
			.addExtraButton((button) => button
				.setIcon('reset')
				.setTooltip('重置为默认值')
				.onClick(async () => {
					this.plugin.settings.pauseInterval = DEFAULT_SETTINGS.pauseInterval;
					await this.plugin.saveSettings();
					this.display();
				}));

		// 时间格式设置
		new Setting(containerEl)
			.setName('时间格式')
			.setDesc('选择时间显示格式')
			.addDropdown((dropdown) => dropdown
				.addOption('mm:ss', 'MM:SS（分:秒）')
				.addOption('ss', '仅秒数')
				.setValue(this.plugin.settings.timeFormat)
				.onChange(async (value) => {
					this.plugin.settings.timeFormat = value as 'mm:ss' | 'ss';
					await this.plugin.saveSettings();
				}));

		// 空行不显示
		new Setting(containerEl)
			.setName('空行不显示时间码')
			.setDesc('空行不显示时间标记')
			.addToggle((toggle) => toggle
				.setValue(this.plugin.settings.skipEmptyLines)
				.onChange(async (value) => {
					this.plugin.settings.skipEmptyLines = value;
					await this.plugin.saveSettings();
				}));

		// 显示间隔 - 数字输入
		new Setting(containerEl)
			.setName('显示间隔（行数）')
			.setDesc('每隔几行显示一次时间码（1=每行都显示）')
			.addText((text) => text
				.setValue(this.plugin.settings.showInterval.toString())
				.setPlaceholder('1')
				.onChange(async (value) => {
					const num = parseInt(value);
					if (!isNaN(num) && num >= 1 && num <= 50) {
						this.plugin.settings.showInterval = num;
						await this.plugin.saveSettings();
					}
				}))
			.addExtraButton((button) => button
				.setIcon('reset')
				.setTooltip('重置为默认值')
				.onClick(async () => {
					this.plugin.settings.showInterval = DEFAULT_SETTINGS.showInterval;
					await this.plugin.saveSettings();
					this.display();
				}));

		// 说明信息
		containerEl.createEl('div', {
			cls: 'setting-item-description',
			text: '说明：语速设置适用于 CJK（中日韩）字符，拉丁字符和数字按 0.4 个 CJK 字符计算。空格不计入字符数。'
		});
	}
}
