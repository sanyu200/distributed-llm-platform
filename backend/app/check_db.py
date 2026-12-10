import asyncio
import asyncpg

async def main():
    conn = await asyncpg.connect("postgresql://postgres:0000@localhost:5432/agricol")
    print(await conn.fetchval("select 1"))
    await conn.close()

asyncio.run(main())