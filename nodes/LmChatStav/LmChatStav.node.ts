import type {
	ILoadOptionsFunctions,
	INode,
	INodeListSearchResult,
	INodeType,
	INodeTypeDescription,
	ISupplyDataFunctions,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { supplyModel } from '@n8n/ai-node-sdk';

type ModelOptions = {
	frequencyPenalty?: number;
	maxRetries?: number;
	maxTokens?: number;
	presencePenalty?: number;
	reasoningEffort?: 'none' | 'minimal' | 'low' | 'medium' | 'high' | 'default';
	responseFormat?: 'text' | 'json_object';
	stavTags?: string;
	temperature?: number;
	timeout?: number;
	topP?: number;
};

/** The credential's Base URL without trailing slashes, so the model list and the
 *  chat calls go to the same paths. An empty one is refused: the OpenAI client
 *  would otherwise fall back to api.openai.com and send the Stav key there. */
function requireBaseUrl(node: INode, url: unknown): string {
	const baseUrl = String(url ?? '').trim().replace(/\/+$/, '');
	if (!baseUrl) {
		throw new NodeOperationError(
			node,
			'The Stav API credential has no Base URL',
			{ description: "Set 'Base URL' in the credential, normally https://api.stav.ai/v1" },
		);
	}
	return baseUrl;
}

export class LmChatStav implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Stav Chat Model',
		name: 'lmChatStav',
		icon: { light: 'file:../../icons/stav.svg', dark: 'file:../../icons/stav.dark.svg' },
		group: ['transform'],
		version: [1, 1.1],
		defaultVersion: 1.1,
		description: 'Chat models through Stav, the EU-sovereign AI gateway',
		subtitle: '={{ typeof $parameter.model === "string" ? $parameter.model : ($parameter.model?.cachedResultName || $parameter.model?.value || "") }}',
		defaults: {
			name: 'Stav Chat Model',
		},
		codex: {
			categories: ['AI'],
			subcategories: {
				AI: ['Language Models', 'Root Nodes'],
				'Language Models': ['Chat Models (Recommended)'],
			},
			resources: {
				primaryDocumentation: [
					{
						url: 'https://stav.ai/docs',
					},
				],
			},
		},

		inputs: [],

		outputs: [NodeConnectionTypes.AiLanguageModel],
		outputNames: ['Model'],
		credentials: [
			{
				name: 'stavApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: '={{ String($credentials?.url ?? "").trim().replace(/\\/+$/, "") }}',
		},
		properties: [
			{
				displayName:
					'If using JSON response format, you must include the word "json" in the prompt in your chain or agent',
				name: 'notice',
				type: 'notice',
				default: '',
				displayOptions: {
					show: {
						'/options.responseFormat': ['json_object'],
					},
				},
			},
			{
				displayName: 'Model Name or ID',
				name: 'model',
				type: 'options',
				description:
					'The model, or Router, that answers. The list shows only what your workspace policy allows. "auto" uses your default Router. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
				typeOptions: {
					loadOptions: {
						routing: {
							request: {
								method: 'GET',
								url: '/models',
								qs: {
									output_modalities: 'text',
								},
							},
							output: {
								postReceive: [
									{
										type: 'rootProperty',
										properties: {
											property: 'data',
										},
									},
									{
										type: 'setKeyValue',
										properties: {
											name: '={{$responseItem.id}}',
											value: '={{$responseItem.id}}',
										},
									},
									{
										type: 'sort',
										properties: {
											key: 'name',
										},
									},
								],
							},
						},
					},
				},
				default: 'auto',
				displayOptions: {
					show: {
						'@version': [1],
					},
				},
			},
			{
				displayName: 'Model',
				name: 'model',
				type: 'resourceLocator',
				default: { mode: 'list', value: 'auto' },
				required: true,
				description:
					'The model, or Router, that answers. The list shows only what your workspace policy allows. "auto" uses your default Router.',
				modes: [
					{
						displayName: 'From List',
						name: 'list',
						type: 'list',
						placeholder: 'Select a model...',
						typeOptions: {
							searchListMethod: 'searchModels',
							searchable: true,
						},
					},
					{
						displayName: 'ID',
						name: 'id',
						type: 'string',
						placeholder: 'e.g. deepseek-ai/deepseek-v4-1-flash',
					},
				],
				displayOptions: {
					show: {
						'@version': [{ _cnd: { gte: 1.1 } }],
					},
				},
			},
			{
				displayName: 'Options',
				name: 'options',
				placeholder: 'Add Option',
				description: 'Additional options to add',
				type: 'collection',
				default: {},
				options: [
					{
						displayName: 'Frequency Penalty',
						name: 'frequencyPenalty',
						default: 0,
						typeOptions: { maxValue: 2, minValue: -2, numberPrecision: 1 },
						description:
							"Positive values penalize new tokens based on their existing frequency in the text so far, decreasing the model's likelihood to repeat the same line verbatim",
						type: 'number',
					},
					{
						displayName: 'Max Retries',
						name: 'maxRetries',
						default: 2,
						description: 'Maximum number of retries to attempt',
						type: 'number',
					},
					{
						displayName: 'Maximum Number of Tokens',
						name: 'maxTokens',
						default: -1,
						description:
							'The maximum number of tokens to generate in the completion. -1 leaves it to the model.',
						type: 'number',
					},
					{
						displayName: 'Presence Penalty',
						name: 'presencePenalty',
						default: 0,
						typeOptions: { maxValue: 2, minValue: -2, numberPrecision: 1 },
						description:
							"Positive values penalize new tokens based on whether they appear in the text so far, increasing the model's likelihood to talk about new topics",
						type: 'number',
					},
					{
						displayName: 'Reasoning Effort',
						name: 'reasoningEffort',
						default: 'default',
						description:
							'How much the model reasons before it answers. Only models that reason use it.',
						type: 'options',
						options: [
							{ name: 'High', value: 'high' },
							{ name: 'Low', value: 'low' },
							{ name: 'Medium', value: 'medium' },
							{ name: 'Minimal', value: 'minimal' },
							{ name: 'Model Default', value: 'default' },
							{ name: 'None', value: 'none' },
						],
					},
					{
						displayName: 'Response Format',
						name: 'responseFormat',
						default: 'text',
						type: 'options',
						options: [
							{
								name: 'Text',
								value: 'text',
								description: 'Regular text response',
							},
							{
								name: 'JSON',
								value: 'json_object',
								description:
									'Enables JSON mode, which should guarantee the message the model generates is valid JSON',
							},
						],
					},
					{
						displayName: 'Sampling Temperature',
						name: 'temperature',
						default: 0.7,
						typeOptions: { maxValue: 2, minValue: 0, numberPrecision: 1 },
						description:
							'Controls randomness: Lowering results in less random completions. As the temperature approaches zero, the model will become deterministic and repetitive.',
						type: 'number',
					},
					{
						displayName: 'Timeout',
						name: 'timeout',
						default: 360000,
						description: 'Maximum amount of time a request is allowed to take in milliseconds',
						type: 'number',
					},
					{
						displayName: 'Top P',
						name: 'topP',
						default: 1,
						typeOptions: { maxValue: 1, minValue: 0, numberPrecision: 1 },
						description:
							'Controls diversity via nucleus sampling: 0.5 means half of all likelihood-weighted options are considered. We generally recommend altering this or temperature but not both.',
						type: 'number',
					},
					{
						displayName: 'X-Stav-Tags',
						name: 'stavTags',
						default: '',
						placeholder: 'e.g. tier=free, feature=summarise',
						description:
							'Name=value pairs sent in the X-Stav-Tags header, for a Decision Router that sorts traffic on them. Any caller can send any value, so never use them as a control.',
						type: 'string',
					},
				],
			},
		],
	};

	methods = {
		listSearch: {
			async searchModels(
				this: ILoadOptionsFunctions,
				filter?: string,
			): Promise<INodeListSearchResult> {
				const credentials = await this.getCredentials('stavApi');
				const baseUrl = requireBaseUrl(this.getNode(), credentials.url);
				const response = (await this.helpers.httpRequestWithAuthentication.call(this, 'stavApi', {
					method: 'GET',
					url: `${baseUrl}/models`,
					qs: { output_modalities: 'text' },
					json: true,
				})) as { data?: Array<{ id: string; name?: string }> };
				const needle = filter?.trim().toLowerCase();
				const rank = (id: string) => (id === 'auto' ? 0 : id.startsWith('@') ? 1 : 2);
				const results = (response.data ?? [])
					.map((model) => ({
						name:
							model.name && !model.name.includes(model.id)
								? `${model.name} (${model.id})`
								: model.name || model.id,
						value: model.id,
					}))
					.filter(
						(item) =>
							!needle ||
							item.value.toLowerCase().includes(needle) ||
							item.name.toLowerCase().includes(needle),
					)
					// auto first, then the workspace's Routers, then the models in the gateway's order.
					.map((item, index) => ({ item, index }))
					.sort((x, y) => rank(x.item.value) - rank(y.item.value) || x.index - y.index)
					.map(({ item }) => item);
				return { results };
			},
		},
	};

	async supplyData(this: ISupplyDataFunctions, itemIndex: number) {
		const credentials = await this.getCredentials('stavApi');
		// v1 stores the model as a string; v1.1 as a resource locator.
		const modelName =
			this.getNode().typeVersion >= 1.1
				? (this.getNodeParameter('model', itemIndex, '', { extractValue: true }) as string).trim()
				: (this.getNodeParameter('model', itemIndex) as string).trim();
		const options = this.getNodeParameter('options', itemIndex, {}) as ModelOptions;

		const stavTags = options.stavTags?.trim();
		const reasoningEffort =
			options.reasoningEffort && options.reasoningEffort !== 'default'
				? options.reasoningEffort
				: undefined;

		return supplyModel(this, {
			type: 'openai',
			baseUrl: requireBaseUrl(this.getNode(), credentials.url),
			apiKey: credentials.apiKey as string,
			model: modelName,
			temperature: options.temperature,
			topP: options.topP,
			frequencyPenalty: options.frequencyPenalty,
			presencePenalty: options.presencePenalty,
			maxTokens:
				options.maxTokens === undefined || options.maxTokens === -1 ? undefined : options.maxTokens,
			timeout: options.timeout,
			maxRetries: options.maxRetries ?? 2,
			reasoning: reasoningEffort ? { effort: reasoningEffort } : undefined,
			defaultHeaders: stavTags ? { 'X-Stav-Tags': stavTags } : undefined,
			additionalParams:
				options.responseFormat && options.responseFormat !== 'text'
					? { response_format: { type: options.responseFormat } }
					: undefined,
		});
	}
}
