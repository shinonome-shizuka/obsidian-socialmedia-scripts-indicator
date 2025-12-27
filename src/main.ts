import { Plugin, Notice, TFile } from 'obsidian';
import {
	TimeRulerSettings,
	DEFAULT_SETTINGS,
} from './timeCalculator';
import { createTimeRulerExtension, updateGlobalSettings, updateCurrentFileTags } from './timeRulerExtension';
import { TimeRulerSettingTab } from './settings';

export default class TimeRulerPlugin extends Plugin {
	settings: TimeRulerSettings;

	async onload() {
		await this.loadSettings();

		// 注册编辑器扩展
		this.registerEditorExtension(createTimeRulerExtension(this.settings));

		// 添加设置页
		this.addSettingTab(new TimeRulerSettingTab(this.app, this));

		// 添加切换时间标尺的命令
		this.addCommand({
			id: 'toggle-time-ruler',
			name: '切换时间标尺',
			callback: () => {
				this.settings.showTimeRuler = !this.settings.showTimeRuler;
				this.saveSettings();
				new Notice(
					`时间标尺已${this.settings.showTimeRuler ? '启用' : '禁用'}`
				);
			},
		});

		// 监听活动文件变化
		this.registerEvent(
			this.app.workspace.on('active-leaf-change', () => {
				this.updateCurrentFileTags();
			})
		);

		// 初始化当前文件标签
		this.updateCurrentFileTags();
	}

	onunload() {
		// 扩展会自动注销
	}

	/**
	 * 更新当前文件的标签
	 */
	updateCurrentFileTags() {
		try {
			const activeFile = this.app.workspace.getActiveFile();
			if (!activeFile) {
				updateCurrentFileTags([]);
				return;
			}

			// 获取文件缓存
			const fileCache = this.app.metadataCache.getFileCache(activeFile);
			if (!fileCache) {
				updateCurrentFileTags([]);
				return;
			}

			// 获取标签
			const tags = fileCache.tags || {};
			const tagNames = Object.keys(tags);
			updateCurrentFileTags(tagNames);
		} catch (e) {
			console.error('Time Ruler: Error updating file tags', e);
			updateCurrentFileTags([]);
		}
	}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			await this.loadData() as Partial<TimeRulerSettings>
		);
	}

	async saveSettings() {
		await this.saveData(this.settings);
		// 更新全局设置
		updateGlobalSettings(this.settings);
	}
}
