import { useEffect, useState } from 'react'
import MinecraftCardShell from './MinecraftCardShell'

const FALLBACK_AVATAR =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADoAAAA6CAYAAADhu0ooAAAZlklEQVR4nHWaeXBcx33nP93vzcybGcyBgyAJAiR4SSQtiqIO6jLFokmJjiNFidYyN7GkjV1yvFvZym7W2cjOuuJdJ6u4KhUru+VkqyKVS87pWBvbsmxZjmyJkkVRIi2K4n2DJAiAAAECM5jrzbzXvX/0u0B5h0Vg8I7u3/n9ffvXLcbGJzVCABrzEeanEGhlbmkdXk4+F340zUaTRrOJ8hU6uO9pi5lWikrbZs6VzLuChqtwfU1HSTSatNRkLEEuIyhkNKW0osfx6XE6WJixNGBbFk42Sy6XQwqB1hqtNUKIUATzXYBW5i0hRCytADE2PqmFEOYmIlY3GDBSL1A2UlprGo0GjUbdXEPQUpKxepbLVcF4NZIhHoNYOJ2wl4zME88xUBQMlTQD2RaO5UUy5XI58vkcINA6dAtoYeSPx04YQoAYn5jSsUAiodUCpyWdTbPZpFavoZW5cbXlcHYuzcisRgaCRoMKHcZIEDgaLUQiMHRibg06FD1WYrgHVpU69DstACwpyeXzZLNZ0GY+IfnlARcOPRYoaiypEULyIZMDQkCn41Gv13Fd1yjoZjg+nWZiHrQOZklMpjQIoSNjiUgHEdlPBIZQWkR3wqARaJSInx0owIbeWOFMOkNXVxeWZcVWWSBzEJVCIMavXNU6iAGtF06U/LRaLarVKgJoKpsj01nOzShjyliXhKJJQ5nBtRSBLTTXP0EUeOE4OlA1Dskwb1b3Cm7ua+BIE9LFYhHHyUZCm8DRQYCa2SKP6sACZjxFbF+o1+rUG3UEcLGW48CYRUcntTPPqtATQpvwXeBkEYlNoIIA1AJFzf0IQEKD6KThzWgpCVsGfZbnmwDkcjm6CoXYyCJ2mQBkKGwcIAutXa1WqTfqALw/08XeUYuOio1AoIRGx54N8ywaNzFpfCuaI5wx/Ftep6BABILHedFRgr2jFh/MdIGARqNBtVIhAF8TEJooBe0F8aMTyKg1lUqFdruNwmLfRBcXZ1U0XwInDeLpBcMQm04H3hMgQ7wx7o4Vu248BFLrQM7AVDqM3LD8GSucuAq1dpG7ltZptVpopSmVS7H5Ag9LEY8eJZnWUKlWcV0XV0leH+3i0pwKFPwlwBZcCG0uAy+EY8fhHFZGkZiYCOwFAokOPCpAC4w+ieRLmC+8NlpRvDHahass3HabSqUaKZk0ZoyGwojXaDRwXRcPi7cu55mq+Qv8ZAYIcTHOwSRmJDFJEyDwAg8mbJRMndCYWiMDr4lQ4utBTsfKTNYUb48V8JTEdVvUanXCANBaI8P3QyhutVrUazXQ8O5EnslaPLAIAl8QgI0O3hMLLR6Rg4RnQ8VDsNEJVcN/IQvTgccVIe7+8igKZUCbOa7UfN6d7AKg0ajTbrcIiYMUUhAyI8/3qFYrgOCDmQKX5gJhRYDICU/K0LhaI6J8whC3IKGUViiUKS1JRwTCESiigvtKm+8ChRKhEQIiEb0cF6HIY6GzMGH8wUwBgGqlivINrtg6IUG9ZtD1Ui3L8anQLwZorkfJyACBzSOkFBqtwK1XadVnUb5PV6GMnS9hYaM0xltaR95W2sdtVGnMzyKkhdPVQ6arKwpxEaBYWDGiNAkpahLclOD4lKLbybI836RWq1EqlrBDwVvNJu22S9O32T9mRVMkwUqKsPrp+PoC1c3Enu9z+I3vcGTPv6CVx4Z7H+L2B59EWnbkARmAjRICr9PhvZ/8LSf3vohIOdx8379h0wOPY9k2WgbFP8FoPkQSF8S1Cfj9ly0Wr7UQrkur1UTqINjrdePNo9NZOios6DrKBUQYKmZSlRhfCmHCFdBKMT99gdNv/5BWZRJ3fpq58fMoz4/FC6yvhAlF3WlTuXKeZn2O9vwUJ955kfmrl+gIP0DqOFTD0DL4oGMbQ4yCaDoKDk/n0EC9Xjep1mg2UEpxteVw7lqApWGciIUGC+tS0pgqyDkPgdtqsv8Hz9KsT9FTLmJZgvrcFH6nBSoIVTQahdQKgcb32jSuzWBJi3KxQLM+w74fP4fXaEdThUTA1JuwRi6Mq2T1ADg3o7nacvCVQoJZbgEcn04BGpXAzRANIz4XfI2ZVGgBhddxOfnW95g89Q47N3+E//rZT9LX2818ZYp2fQ6t/dhQkXcUnUaFauUqi3py/MFvP8r2TRuZPr6fM3u/i99xE7gbf4sA8rrhkrmrtQh0AtlstlBaM9VyzCokhJfo5YWV3USxjgcLfvjKp3HpGAd/8hwb1wzxyP13srS3wD233ITw24ydPYz2OxHHFYCSCuX7jJ39AOG3uHfTJpb0FHh0593cvGYp777yLSpjp/H9lkHuyDj/P+ZynXsljM+bZaRsNlsI4PxcaiHBFgleKuKxY3A39VMIjY9Pa36Gl775VXqdNLt3fZRM2kEKyZYNK0lLzczoCTyvs8AbAkFbNZm6dAzbgts3rsWWGitj8alPbKMvb/Hac3+IO2/QO7nkM/PHJCbULRFikSHOVlJI3/No+hYjsyF1i19QJHIjGDEs+mgQSqOVptNq8sbfPY2an+R3Hv04PV25gM5JeksFlvV3U5kcRbkuMqibSmsU4Llt5qcuMNDXTU8xD1jYQDnv8PnfuB+3UeWtv3+atltDqSA/RaxIEoFNziYXAOb6hWsBBRyvO4BGBWQ9DNuFqZ7kscYMGlBtl0vH3mbizC94eMddrFjWh5QyKgPptM2qgcXUZ0ZpNKoopeLlINCqzTM3NcGqwX6ctBVMpLEEDA8t4hPbtzB66gCXj+/F77RQ0WIgwdCCd8zlOK0igwBSI7hUkcYacUMoplih5QJSHoa3EJKO8pidvMC7L/w5Nw72s3PLR7ACIcLyIYVFf0+ZVqvBxMghOto3OKBBtz0mz32A7rRY2ltGYgXcVgI2YHH/bTexdvli9r7wDDOTF/BUJ5DPeDAZzlHUxVwySBOQPpKJeW1aGokYDfFNBBCbNJIQCqU7tGtzvPPd/01GNXjykQdIp9NoK2C4QRdOCOgtFxGey9jJg6h2xzAeIfD9JuOnDoBq0VsuICO2F6QGEjuT5rOP7CCHx/7/+w28asXIJYiUjJcXwd8R29NRg09ea9kIIQJPiQ/Fa1QnQ19rQ/E6bouRX/wr1bHD/NrOrXQXcwgtkEpGvDciFLZhWtOXT9Nqmaaa0NBp1JkdPY7WIK00WupEGJr/EkFvscSvbd/CtbFjnD34Cp1WPWS6CWeKyEDR91AHrZFzbgq0GVCHrCN4Mdnc0ITgpNG+R+XKJU7+7O+4YfkQd9+yDiwbLeIWZMiq0BqtTD7Pz45RmxxBaw+tPKpXLzA3Nx2EuoqrRchXgo8lBHdtupENyxdx5NV/onLlIr7XMagrEuHL9SRCBKYSyDnXVDalE7dDw+hQXREsdYx13Po8J37+z9hWh09+fCtp2yJsEokFVo6tK7DQbosjb3yPU++8zOl3XubIG9/H79SD1AgqtvhwqoAgnUrzmx+/j6zlceyNf6HVqCSAM9mPToajiBYkds01VjeE3TxoVhghQwrwNVhK+Z02ExeOcOXEPrZtvpHech4ZrC6MrjHFEEKbsWwQUuH7iosfvM7okbfMuLqD7ymsjMQWViBUMk8CQhb8US4X2bpxmFcPvsH0LVtZtuFuUhknCtegsxmzuYTF5XwrhB0d+UKG5CBI+LCPoKVPq1Hl7M+/S19Xjp13bSYl7QTi6QUlTGPYSW+5TCHvkHFsUilBLpci15XGSdvknTSFXJa+nkKwgE+GVkjzTFW2pcXH7rmN/nKOE2+9iFufAR3WAZ1oDMTGCXmA3VYxBOvkAyHuhgYWCr/tcuX0AWbHT/Lwtk3k8mlkYMYYGkSQ5zoqY92FPP/x8U9SbzSwU2luuONelg6tYv9PfkCjMk3ecSgV8guYV0hGQ4kUGikF2VyarbfewPffPMSV04cY3tyNnc4m0mQhwQn5nO1Frcuwm6DjnNUR3gOCRrPChfd+Rn8xza0bb8SKl9tEeRJIK6JFgCBl2wz1lUF3kSn3ccc928hmu8h4LS4efBPP9w0HDnkmYSeSaC0qEEEfSbLlIzfy7sHznD30KgM33I6dcq5TMhGSwd8yVlzEHgxrQ6JOdbw21YsjzF4+xm03raUrlUaFCJ0QMOinRB6RwoSd0CCtFEuH15LPF0ilM6xYu55872LTEVwQsXFURJUikEUicDIZbt20mrkLx5gaPYXnu8QPhtaOEtwYyJIx7TNekKCNgCFq+UrgNeqMfPAapYzg9g03ghXTQS101Ns12BGzFa10dC2XLzJ0w81YdsrQQ6eLNZvuJu1kY+tHTtCJX1H+oBFIabFlwxpKjs2lQz+l3XBjQ2kRlZho+0oIZNYyF6M+q9YR8oZ8FuVRnZngyun9bLhhJYVCJmG7JBsJLakCAVVEMoRl0T24BqerjJAm5G1L0DO4nKWrb8KybZSMXJqob+G4CwlAPuewce0wE6fepzY9glKeqQwRtAbSBREqsxlJ/Ak6QmHEaAMDHbfFhV+8gvRcblm3BlvKuOMXlp4oZOKiZHinBgm5rjLDG27BttMBIRAoIbHtFMObbqNneDW2ZQVZYBQM/aKEwLBs01EUmK3DzeuHkarJmff24LXrkfdCpA7TTwN2MaOYqoUeFNE2XjShEriVq1w+vp+BRSWW9ZfRCnzVQfk+CNNbN3VW4Sk/iV9opfEtmxU3ryVbKGNJGXlFYOb1tE3fqo202x4T50+jXbNxJKUEKbGERMiAt2oQUmJbNgP9ixjoKzN+/G1q9/06Jadgnr0uKADscibYAxMGN1UAAGFZ6XTqnD30Gq3aVTbeeQ/5XI5Ox+W9kyOcHx3Hsmwy6QytdptqrUG1WqXp+tEioeV26KD5jCqy9patgYIhNgqU5/Otbz7PP37722TSNlJ7tOtVtBakMxm6i3nKxQIZK0277eIrjxWDy7h13QrSKZv1q4c48/ODjLz3Oht37sbO5M2qhnjDUQN2KeMDtmn/RwGs8L0OSnm0KrNcPLyHrqzDAw8+xI2rl3P1ygRnXj3Aa+8cwZaC/r5elizu4dDRU7TcDlqb0ArzYHBoiK5CeUEfOP4I8vk87WaLs6cvEZ5NUMqP7u3atYujx04wOnYZ12tzt+tx89rlpDMWN64aILfvPUaPvMXaLTsQXWYRYclMtO4VgN3jdNCkor0RDShfMXl6PyMHX6dem6V29TKDA4uRwiaVzjKw/Aae/NznWbd+A/2lMisHe1Geyx/9xbOMjY1j2SmUMozFsiw+/Vu/xe7du7FTqcjOobIpO8XuT+3m2sw1/vIvn8H3fRACS6ZodzyWLVvG1/7sa2it2fPmHkbOnWbDymH6S2naHZdSU9Jd7mVqepRfvPC/cIrdrNy0nSXr7kJaYZ0X2DY+A0WiwxWEAOMUcPoGGR85jPI88pkcL/3wZZb0/zuWLl7MTevWc9O6dUEue+QKvfxx1yBf+tIX2bjxZt7et490KsVDDz3EY489Rj6fS3QW4iSW0hzAeOKJxxkdvcRLL72E53W46+67OXbsGE899RTFUol0KsWjn3wUAfhaobXPpYsX+O5rf033on7Gp2aYnR5n5fBGyOZQIqQwARk6+MFRfXa+iwNjicTE7JtMXTzKK3/1B6h2nd/5zGM88elPk3Uy5pxDomYKS9O9ZBil4MUXX+T5558nk8nwuSc/x333bSWXyyKktSBck4tB0CilaTQbvPnmmzz77N/Q6XT4zGc+y4MPPohtpwwwxcUyOFPRoVKt8tyzz/GNb/w1VjrHrt/9C/qGPwJIpBJRVbIBluVbHNDZxPwCqaEzf412s4bXbvH8P3yHqdl5/uiLX6Knu0yr0aDjNkxOSRshJHZK8sgjv8HDDz9sirSUpmRE4pEQVARIHSgsTT7e/8D97Ny505QRKbGkRFgiqO8iSgmlNDMzs/zPp/+UH/3wRzQadayOR2N+Gq2V2fIQ8ZaKbdk2Wc9juBsuziVtJrFSaWQ6B75HtV7j+y/9gBOnTvLl//Ylli0bZFHPIgqFAr72sYQdUCWJFfa4rgMeIcD3lWmQBfkbtj3DILMtOzxwQFBwE+aBubk5ZmauMTp6iaf/7GlOnDyB23JBWtiZHJadIQq3oL6s6BaIM+cv6vlajavNDD8dsQMBNRqftuvSqk7h1maZOPUe77/6bRzbIpW2yRWz/Ml//xO2bt1KNptFSpk47hJHRsRAAK0Vx0+c4Pd+7z8B8MzXv87GmzYikutCdKIEGUXDXlej2WTPnj185StfZb4+j+d1cF3NrTt/k0XrN+PkFpMvlMk4ObQU0dQ7V3awHcehVquxKNtioFhgvBpyXxvdmeX0vh8xeeYgnttmzebtDN30UcbPHuLcwR/zn3//CwwNDrBjxw52/9vdLFmyhGzGQURnwXSsQBCKmUyGO7bcQU93D12FrgS3DYFKRKRGK03bdZm4coV/+vY/8tpPX+PS6GU6ymLNHQ+wdO0mLhx+hwsHX+Xy0bfp3XAbt9z36WjNqQUsLQr6HRdxeWJK12o1Go0GUy2Hn42kAIWWivrUBHv+4avIVIE7fuVxSkvWGMjuKFqNOSrjpxg5upeJs4fIiRaDy4f46H3b2f3opxgYGCCVSgUHtEJSbgDEdV2EkKRSKdKpFEkuq5Sm3W4zMTHOd154gTfffJNLo6O0FCxbcxsrbtpGcWgtuXwXSBtf+9THL/D+j7+J6zbY9sT/oNC7LAKsncMefU7LKKq1ZmZmBqUU+ycLnJtVKC1wW3UaMxOksjlyxV4s20KQMjvcStFWbXS7SbNeoTJ2jvFT7zJx/ADpjGb9+vXce++9fHzXLgYHB0mn0wgp4t5QgqSjNe1Oh7HxMV5++WXe3ruXY8dP0er4LFt3JwPr76Rn6WqcfBmZyWJZNkJaUdtEeR2alWncRoOuvgHSThdCaFb3CO7on0cKibg8cVULoNlqUq1WafkWPzyXxVMapYiYStiBEHH2xKGpFJ7XptNpUL92hSvnD3P+wCvUr43T09fHJ3Y9wBd+/79QLBauAyej+Hxlnq8/8wyv/OQVrs7M4HQPsfbOB1i0YjOl3qXY6UxUYrRcwGSDBYVYeKpTSFISfnVNk6zlUygUsENhsxkHN9MC1+XOZR57R21EkNDRFnrwIz4NEHBkKbHTDnYmg5MvUliygoEbbuPHf/UFzp87w/GjA7TbLloXWDBQ8IfbbnPkyBHOnj1HvruPbY/9IV09y7BSWSyRiqhjuOxa2Pgyipu1ghUZcsugImt5ZDKOActwiaXR5LvMiY6hrhbrFwUD6fDAhLhu8HgyjYx2yKS0SKfz5LuXkM2V0EqxbHCQVCqdAJ0E8ADpTJrBoUEUmnyum67SAE66gCVTIM2unRagpTlVJpQKPBgKEGKAibkN/YLlebPnm8/nwNTVoAQIgW3ZlMtl0LCpt8ZQWRDaMmpViEjbhZtWyKAzE4S559Nut8hkMtyyeTNO1kk6MSIMAJlMhttuuxUnk8bvuOAbQi+DvlO8v2J+u+0Wc5NjtFsNVFDOQmctLws29c4DmmKxiG3bRD2j5CedTgcHf+HupXUWd8WejHQSxG2ixL6iCvNFa9punVptljWrV7Fjx8fMhAmKlDwNk0ql2L79Y6xctYZqbRavXTeHNKzYwDqIALdV5/BP/5afPfsUk2cO4vsd3PlZ6tem6c0q7lxaAzT5fB7HcQh31xYoGk6ey5mHLHw+uqzO4vzCk5kmSsJVvI48LYItCQ3UpseRvssDu3ZRLpeDrUSRnA20MnRNSkrlMr/yiV1IoahcGw+GDr1lelLtZoP9P3qek29/j7npEeZmxnDrVfZ9//9wed+32DbYwBYKx3HI5/MLHBiTLR3yT4OrxUIRJ50hLXy2DdUZKklj10DBxAFOQpCInSQZHzlKLpdj+/aP4WQckk8nU8GwF4XjZNh23zZy2TQTI0dNxyNIE600Hc9l3/e+wcX3X+bBXfczNLQcLWxG3n+dgVyDp373CTIWpFNpisViIgoNvnzYowmjF0ulyLP3Lq2wvj8IIk3iHEMcuqGe0veYmx5l3br1rFm71pyQRidUC8MivCKQQrJiaT8DixYxN3kRhQf4Ud/nyqE9jB55nUd//SH+w+f/Pfl8F82rF1mZmeErX/4i2WyWTMahXC4RJS0hnpotl2DOZFgR5V6pWCCfNyubTb3z3LNckUqYJzyPJGS8x9pWHtWxs9x77xYKufx15WRhfwFMG1hrn8rVcdYOLWZubMTsbgcNcs9tcOClZ1k5vIQnP/fb9PT1YFuSX71rFU9+9nEA8vk8pVIpJmFCJOYRZpkW6xYElRTxqRQBuXwey05RrVZZnm/Qv9bmyEyOczPhblYct1oL/Po1mnMzLC6XTJuYuMSLxLdodaI1vlLMX7vCYG+RRvUkfn0eK51DANPnDzM3P8vnd29n5twx1MAKvvLHX6a7uweAUqlIJuMQI2a8CamDKhB06hd6U0c92tgAjpOht6eHTCZD1vK4Y1GVncMdBgohKoanODXjp48i/TZWfYrpi2dRXnjO7PqWFVFnr1mvMD9zhcElvUi/yfiZo0gtENrn8L/+MympWbV8EKe4CE9k6e7uIZ1O09trfoernrh3QQCQ5orUyTgKd5uuUzx80bZNnS0UilhSsshx2TZYZcdwm+FynA9Xzh2it5wjJz1GDr9NZWYc3w9XRaEh49Dylc/kxbN0Wi6FfI7eUo7L595Da59GY5YbVvXw9T//Gqtv30Gq0IuUgmKhQKlUwrLsCM0j8RckhzHu/wP7uEpQM0YR8AAAAABJRU5ErkJggg=='

const FALLBACK_PROFILE = {
  avatar_url: FALLBACK_AVATAR,
  name: 'Dharshan Balaji',
  login: 'dharshan-X',
  html_url: 'https://github.com/dharshan-X',
  bio: 'Software Engineer & Open Source Contributor',
  public_repos: 65,
  followers: 11,
  following: 5,
}

const FALLBACK_REPOS = [
  {
    id: 1,
    name: 'Sanjay_portfolio',
    html_url: 'https://github.com/dharshan-X',
    language: 'TypeScript',
    stargazers_count: 0,
    forks_count: 0,
  },
  {
    id: 2,
    name: 'droidgravity',
    html_url: 'https://github.com/dharshan-X',
    language: 'JavaScript',
    stargazers_count: 2,
    forks_count: 0,
  },
  {
    id: 3,
    name: 'antigravity-android',
    html_url: 'https://github.com/dharshan-X',
    language: 'JavaScript',
    stargazers_count: 0,
    forks_count: 1,
  },
]

function RepoBookIcon() {
  return (
    <svg className="mc-svg-icon" width="15" height="15" viewBox="0 0 16 16" fill="none">
      <rect x="2" y="3" width="12" height="10" fill="#1a1a1a" />
      <rect x="3" y="4" width="4" height="8" fill="#f5f5f5" />
      <rect x="9" y="4" width="4" height="8" fill="#e0e0e0" />
      <rect x="7" y="4" width="2" height="8" fill="#555555" />
      <rect x="4" y="6" width="2" height="1" fill="#777777" />
      <rect x="4" y="8" width="2" height="1" fill="#777777" />
      <rect x="10" y="6" width="2" height="1" fill="#777777" />
      <rect x="10" y="8" width="2" height="1" fill="#777777" />
    </svg>
  )
}

export default function GithubProfileCard({ username }) {
  const [profile, setProfile] = useState(null)
  const [repos, setRepos] = useState(null)

  useEffect(() => {
    let active = true

    async function fetchGithubData() {
      try {
        const [profileRes, reposRes] = await Promise.all([
          fetch(`https://api.github.com/users/${username}`),
          fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=3`),
        ])
        if (!active || !profileRes.ok || !reposRes.ok) return
        const [profileJson, reposJson] = await Promise.all([
          profileRes.json(),
          reposRes.json(),
        ])
        if (!active) return
        setProfile(profileJson)
        if (Array.isArray(reposJson) && reposJson.length > 0) {
          setRepos(reposJson)
        }
      } catch {
        // Keep fallback profile/repos silently when GitHub API is offline or rate-limited
      }
    }

    fetchGithubData()
    return () => {
      active = false
    }
  }, [username])

  const data = profile || FALLBACK_PROFILE
  const repoData = repos || FALLBACK_REPOS

  return (
    <MinecraftCardShell
      cols={38}
      maxRows={17}
      maxHeight={13}
      baseDepth={8}
      ariaLabel="Dharshan Balaji GitHub Profile Card"
    >
      <header className="mc-header">
        <div className="mc-avatar-slot">
          <img
            className="mc-avatar-img"
            src={data.avatar_url || FALLBACK_AVATAR}
            alt={`${data.name || data.login} avatar`}
          />
        </div>
        <div className="mc-identity">
          <h3 className="mc-name">{data.name || data.login}</h3>
          <a
            className="mc-handle"
            href={data.html_url}
            target="_blank"
            rel="noreferrer"
          >
            @{data.login}
          </a>
        </div>
      </header>

      <p className="mc-bio">
        {data.bio || FALLBACK_PROFILE.bio}
      </p>

      <div className="mc-pixel-divider" aria-hidden="true" />

      <div className="mc-stats" role="list" aria-label="GitHub statistics">
        <div className="mc-stat-slot" role="listitem">
          <div className="mc-stat-top">
            <svg className="mc-svg-icon" width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <rect x="1" y="2" width="10" height="8" fill="#1a1a1a" />
              <rect x="2" y="3" width="8" height="2" fill="#8c8c8c" />
              <rect x="2" y="6" width="8" height="3" fill="#666666" />
              <rect x="5" y="4" width="2" height="3" fill="#ececec" />
            </svg>
            <span className="mc-stat-value">{data.public_repos}</span>
          </div>
          <span className="mc-stat-label">REPOS</span>
        </div>

        <div className="mc-stat-slot" role="listitem">
          <div className="mc-stat-top">
            <svg className="mc-svg-icon" width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="8" height="8" fill="#1a1a1a" />
              <rect x="3" y="3" width="6" height="6" fill="#9a9a9a" />
              <rect x="3" y="3" width="6" height="2" fill="#444444" />
              <rect x="4" y="6" width="1" height="1" fill="#1a1a1a" />
              <rect x="7" y="6" width="1" height="1" fill="#1a1a1a" />
              <rect x="5" y="7" width="2" height="1" fill="#555555" />
            </svg>
            <span className="mc-stat-value">{data.followers}</span>
          </div>
          <span className="mc-stat-label">FOLLOWERS</span>
        </div>

        <div className="mc-stat-slot" role="listitem">
          <div className="mc-stat-top">
            <svg className="mc-svg-icon" width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="8" height="8" fill="#1a1a1a" />
              <rect x="3" y="3" width="6" height="6" fill="#ececec" />
              <rect x="4" y="5" width="1" height="1" fill="#1a1a1a" />
              <rect x="7" y="5" width="1" height="1" fill="#1a1a1a" />
              <rect x="5" y="7" width="2" height="1" fill="#555555" />
            </svg>
            <span className="mc-stat-value">{data.following}</span>
          </div>
          <span className="mc-stat-label">FOLLOWING</span>
        </div>
      </div>

      <div className="mc-pixel-divider" aria-hidden="true" />

      <div className="mc-section-head">
        <h4 className="mc-section-title">RECENT ACTIVITY</h4>
      </div>

      <div className="mc-repo-list" role="list">
        {repoData.map((repo) => (
          <a
            key={repo.id}
            className="mc-repo-row"
            role="listitem"
            href={repo.html_url}
            target="_blank"
            rel="noreferrer"
          >
            <div className="mc-repo-icon-well" aria-hidden="true">
              <RepoBookIcon />
            </div>
            <div className="mc-repo-body">
              <div className="mc-repo-name">{repo.name}</div>
              <div className="mc-repo-meta">
                {repo.language && (
                  <span className="mc-meta-item">
                    <span className="mc-lang-pixel" aria-hidden="true" />
                    {repo.language}
                  </span>
                )}
                <span className="mc-meta-item" title="Stars">
                  <svg className="mc-svg-icon" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <rect x="5" y="1" width="2" height="10" fill="#555555" />
                    <rect x="1" y="5" width="10" height="2" fill="#555555" />
                    <rect x="4" y="4" width="4" height="4" fill="#1a1a1a" />
                    <rect x="5" y="5" width="2" height="2" fill="#ececec" />
                  </svg>
                  {repo.stargazers_count}
                </span>
                <span className="mc-meta-item" title="Forks">
                  <svg className="mc-svg-icon" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <rect x="2" y="2" width="2" height="2" fill="#555555" />
                    <rect x="8" y="2" width="2" height="2" fill="#555555" />
                    <rect x="3" y="4" width="1" height="2" fill="#555555" />
                    <rect x="8" y="4" width="1" height="2" fill="#555555" />
                    <rect x="3" y="6" width="6" height="1" fill="#555555" />
                    <rect x="5" y="7" width="2" height="3" fill="#555555" />
                  </svg>
                  {repo.forks_count}
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </MinecraftCardShell>
  )
}
