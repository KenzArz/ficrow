<?php

namespace App\Services\Ai;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class NvidiaClient
{
    public function isConfigured(): bool
    {
        $apiKey = config('services.nvidia.api_key');

        return is_string($apiKey) && trim($apiKey) !== '';
    }

    /**
     * @param  list<array{role: string, content: string}>  $messages
     * @param  list<array<string, mixed>>  $tools
     * @return array{content: string, tool_calls: list<array{id: string, name: string, arguments: array<string, mixed>}>}|null
     */
    public function chat(array $messages, array $tools = [], float $temperature = 0.4): ?array
    {
        if (! $this->isConfigured()) {
            return null;
        }

        $apiKey = (string) config('services.nvidia.api_key');
        $model = (string) config('services.nvidia.model', 'meta/llama-3.3-70b-instruct');
        $baseUrl = rtrim((string) config('services.nvidia.base_url', 'https://integrate.api.nvidia.com/v1'), '/');
        $timeout = (int) config('services.nvidia.timeout', 30);

        $payload = [
            'model' => $model,
            'messages' => $messages,
            'temperature' => $temperature,
            'max_tokens' => 1024,
        ];

        if ($tools !== []) {
            $payload['tools'] = $tools;
            $payload['tool_choice'] = 'auto';
        }

        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->timeout($timeout)
                ->post($baseUrl.'/chat/completions', $payload);

            if (! $response->successful()) {
                Log::warning('NVIDIA AI API returned non-success status', [
                    'status' => $response->status(),
                    'body' => substr($response->body(), 0, 500),
                ]);

                return null;
            }

            /** @var array<string, mixed> $json */
            $json = $response->json() ?? [];
            $choice = is_array($json['choices'][0] ?? null) ? $json['choices'][0] : [];
            $message = is_array($choice['message'] ?? null) ? $choice['message'] : [];

            $content = is_string($message['content'] ?? null) ? trim($message['content']) : '';
            $rawToolCalls = is_array($message['tool_calls'] ?? null) ? $message['tool_calls'] : [];
            $parsedToolCalls = [];

            foreach ($rawToolCalls as $call) {
                if (! is_array($call)) {
                    continue;
                }

                $function = is_array($call['function'] ?? null) ? $call['function'] : [];
                $name = is_string($function['name'] ?? null) ? $function['name'] : '';
                if ($name === '') {
                    continue;
                }

                $rawArgs = $function['arguments'] ?? '{}';
                $decodedArgs = is_string($rawArgs) ? json_decode($rawArgs, true) : $rawArgs;

                $parsedToolCalls[] = [
                    'id' => is_string($call['id'] ?? null) ? $call['id'] : (string) Str::uuid(),
                    'name' => $name,
                    'arguments' => is_array($decodedArgs) ? $decodedArgs : [],
                ];
            }

            return [
                'content' => $content,
                'tool_calls' => $parsedToolCalls,
            ];
        } catch (Throwable $exception) {
            Log::warning('NVIDIA AI API request failed', [
                'error' => $exception->getMessage(),
            ]);

            return null;
        }
    }
}
