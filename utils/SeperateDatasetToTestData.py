import pandas as pd
from sklearn.model_selection import train_test_split

# 1. Load bộ dữ liệu 90MB đã clean của bạn
df = pd.read_csv('../data/clean_data.csv')

# 2. Tách dữ liệu (Ví dụ: 80% để train ban đầu, 20% để làm dữ liệu mới/test)
# Shuffle=True giúp dữ liệu được lấy ngẫu nhiên, khách quan hơn
train_df, new_data_df = train_test_split(df, test_size=0.2, random_state=42, shuffle=True)

# 3. Xuất ra các file riêng biệt để bạn nạp vào code test/preprocess của mình
train_df.to_csv('../data/data_initial_train.csv', index=False)
new_data_df.to_csv('../data/data_for_retrain_test.csv', index=False)

print(f"Đã tách xong!")
print(f"File train ban đầu: {train_df.shape}")
print(f"File dùng để test/retrain: {new_data_df.shape}")