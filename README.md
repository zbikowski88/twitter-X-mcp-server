# X Tools for Claude MCP

A lightweight, open-source toolkit that enables Claude to search Twitter efficiently with natural language and display results based on user intent. Designed for both raw data viewing and optional analysis.

## Features

- **Natural Language Search**: Ask Claude to search Twitter in plain English
- **Twitter Search**: Search tweets using natural language or advanced Twitter syntax
- **Professional Formatting**: Clean, markdown-formatted tweet display
- **Flexible Output**: Display raw tweets or add analysis based on what you ask for
- **Advanced Filtering**: Find tweets by keywords, users, dates, engagement metrics, and more
- **Pagination Support**: Retrieve more than the default 20 tweets per search when needed

## Installation

### Prerequisites

- Node.js v16+
- Claude for Desktop
- Free RapidAPI key with access to the "The Old Bird API" (Twitter154) endpoint

### RapidAPI Key Setup

1. Visit [The Old Bird API on RapidAPI](https://rapidapi.com/datahungrybeast/api/twitter154) (if that link moves again, search RapidAPI for "twitter154")
2. Sign up for a RapidAPI account if you don't have one
3. Subscribe to the API (there is a free tier available)
4. Once subscribed, copy your RapidAPI key from your dashboard

### Setup Steps

1. **Clone this repository**:
   ```bash
   git clone https://github.com/zbikowski88/twitter-X-mcp-server
   cd twitter-X-mcp-server
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Create your configuration**:
   - Copy the `x-tools` entry from `mcp.json.example` into Claude Desktop's `claude_desktop_config.json` (merge it into the existing `mcpServers` object if the file already has one)
   - Replace the path with the absolute path to `main.js` and add your own RapidAPI key

   ```json
   {
     "mcpServers": {
       "x-tools": {
         "command": "node",
         "args": ["YOUR_ABSOLUTE_PATH_TO/main.js"],
         "env": {
           "RAPIDAPI_KEY": "your_rapidapi_key"
         }
       }
     }
   }
   ```

4. **Configure Claude for Desktop**:
   - On Windows: the file is `%APPDATA%\Claude\claude_desktop_config.json`
   - On macOS: the file is `~/Library/Application Support/Claude/claude_desktop_config.json`
   - You can also open it from Claude Desktop under Settings > Developer > Edit Config
   - Copy `rules/claude-rules.md` and `knowledge/TwitterSearchSyntaxGuide.txt` to your Claude knowledge base directory
   - Restart Claude Desktop for the changes to take effect

## Use it from Claude on your phone (remote server)

Claude Desktop runs this server on your computer. To use it from the Claude mobile app or claude.ai instead, host it online and add it as a custom connector. This repo includes a `render.yaml` for [Render](https://render.com)'s free plan, and every step works from a phone browser.

1. **Get your own RapidAPI key** (see [RapidAPI Key Setup](#rapidapi-key-setup)).
2. **Deploy to Render**: sign in to [dashboard.render.com](https://dashboard.render.com) with GitHub, tap **New** > **Blueprint**, pick this repository, and paste your RapidAPI key when Render asks for `RAPIDAPI_KEY`. Tap **Deploy Blueprint**.
3. **Copy your secret**: open the `x-tools-mcp` service > **Environment**, and copy the value of `MCP_SECRET` (Render generated it).
4. **Build your connector URL**: your service address (shown at the top of the service page) + `/mcp/` + the secret, for example `https://x-tools-mcp-abcd.onrender.com/mcp/YOUR_MCP_SECRET`. Treat this URL like a password: anyone who has it can use your RapidAPI quota.
5. **Add it to Claude**: on [claude.ai](https://claude.ai) open **Customize** > **Connectors** > **Add custom connector**, name it `X Tools`, paste the URL, leave the OAuth fields empty, and tap **Add**. It then shows up in the mobile app too.
6. **Try it**: in a chat, ask "Search X for the latest tweets about AI".

Notes:

- On Render's free plan the server sleeps after 15 minutes without use, so the first search after a break can take up to a minute. If Claude reports the connector as unreachable, try again a moment later.
- If your account's connector dialog has a **Request headers** section, you can instead use the URL without the secret (`https://.../mcp`) and add the header `Authorization` with the value `Bearer YOUR_MCP_SECRET`.
- To change the secret, edit `MCP_SECRET` in Render, then remove the connector in Claude and add it again with the new URL.
- To run the HTTP mode yourself elsewhere: set `RAPIDAPI_KEY`, `MCP_SECRET` (16+ random characters) and optionally `PORT`, then run `npm run start:http`.

## Available Tools

### Twitter Search

The tool is primarily designed to be used with natural language. Simply ask Claude to search for something on Twitter, and it will interpret your request.

```
searchTwitter(query: "keyword", section: "latest", limit: 20)
```

Search Twitter using natural language or advanced syntax:

- `query`: Search query (supports Twitter's advanced search operators)
- `section`: "latest" or "top" results (default: "latest")
- `limit`: Number of tweets to return (default: 20)

## Natural Language Examples

### Simple Query

Ask Claude:
```
Show me recent tweets about artificial intelligence
```

### User-Focused Query

Ask Claude:
```
Find the latest tweets from Elon Musk that mention SpaceX
```

### Complex Natural Query

Ask Claude:
```
Search for tweets about climate change with at least 100 likes from the past month
```

### Analysis Request

Ask Claude:
```
What's the sentiment around the new Bitcoin ETF based on recent tweets?
```

## Direct Syntax Examples

For those who prefer direct syntax:

```
from:elonmusk spacex since:2023-01-01
```

```
"artificial intelligence" filter:images min_faves:100
```

```
climate action min_retweets:50 -filter:retweets
```

## Required Files

This tool includes several important files that must be properly set up:

- **main.js**: The main application file
- **tools/twitter.js**: The Twitter search implementation
- **rules/claude-rules.md**: Instructions for Claude to display search results appropriately
- **knowledge/TwitterSearchSyntaxGuide.txt**: Reference guide for Twitter search syntax

Make sure all these files are placed in the correct locations in your Claude setup.

## Search Syntax

The tool supports all standard Twitter search operators, which Claude can apply from your natural language:

### Users
- `from:username` - Tweets sent by a specific account
- `to:username` - Replies to a specific account
- `@username` - Tweets mentioning the account

### Media and Links
- `filter:media` - Tweets with any media
- `filter:images` - Tweets with images
- `filter:native_video` - Tweets with videos
- `filter:links` - Tweets with links

### Dates
- `since:YYYY-MM-DD` - Tweets after this date
- `until:YYYY-MM-DD` - Tweets before this date

### Engagement
- `min_retweets:n` - Tweets with at least n retweets
- `min_faves:n` - Tweets with at least n likes
- `min_replies:n` - Tweets with at least n replies

## Troubleshooting

Common issues:

- **API Key Not Found**: Ensure your RapidAPI key is correctly set in `claude_desktop_config.json`
- **Path Errors**: Make sure you're using full absolute paths with proper escaping in Windows (`\\`)
- **No Results**: Check that your search query is valid and not too restrictive
- **Claude Behavior Issues**: Make sure you have the latest version of `rules/claude-rules.md` that includes the flexible output instructions
- **Missing Files**: Verify that `rules/claude-rules.md` and `knowledge/TwitterSearchSyntaxGuide.txt` are properly added to your Claude rules and knowledge base

## Development

To modify the tool:

1. Edit the files in the `tools/` directory
2. Update the formatting in `formatTwitterResults()` function if needed
3. Restart Claude for Desktop to see changes

## License

This project is licensed under the MIT License.

## Acknowledgements

- Model Context Protocol (MCP) by Anthropic
- RapidAPI Twitter154 API
- Axios
- Zod

---

**Note**: This tool is designed to work with the Claude AI assistant and provide Twitter search results with flexible display options based on user intent.