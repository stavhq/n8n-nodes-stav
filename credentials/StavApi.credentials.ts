import type {
	ICredentialDataDecryptedObject,
	ICredentialTestRequest,
	ICredentialType,
	IHttpRequestOptions,
	INodeProperties,
	Icon,
} from 'n8n-workflow';

export class StavApi implements ICredentialType {
	name = 'stavApi';

	displayName = 'Stav API';

	icon: Icon = { light: 'file:../icons/stav.svg', dark: 'file:../icons/stav.dark.svg' };

	documentationUrl = 'https://stav.ai/docs';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			description:
				'Your Stav API key (starts with "sk_stav_"). Create one in the Stav portal under API Keys. A key scoped to inference:chat is enough.',
		},
		{
			displayName: 'Base URL',
			name: 'url',
			type: 'string',
			required: true,
			default: 'https://api.stav.ai/v1',
			description:
				'The Stav gateway URL. Change it only if you send requests through a proxy of your own.',
		},
	];

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{ String($credentials?.url ?? "").trim().replace(/\\/+$/, "") }}',
			url: '/models',
		},
	};

	async authenticate(
		credentials: ICredentialDataDecryptedObject,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		requestOptions.headers ??= {};

		requestOptions.headers['Authorization'] = `Bearer ${credentials.apiKey}`;

		return requestOptions;
	}
}
